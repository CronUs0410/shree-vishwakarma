import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Edit, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { productSchema, type ProductFormData, sanitizeSearchQuery } from "@/lib/validations";
import { db } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

interface Category {
  id: string;
  name: string;
  isActive: boolean;
}

interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  price: number;
  mrp: number;
  stock: number;
  description: string;
  images: string[];
  isActive: boolean;
}

type CloudinarySignatureResponse = {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
};

const AdminProducts = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      mrp: 0,
      description: "",
      categoryId: "",
      stock: 0,
      isActive: true,
    },
  });

  const editForm = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      mrp: 0,
      description: "",
      categoryId: "",
      stock: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    const productsQ = query(collection(db, "products"), orderBy("createdAt", "desc"));
    const unsubProducts = onSnapshot(
      productsQ,
      (snap) => {
        setProducts(
          snap.docs.map((d) => {
            const data = d.data() as Omit<Product, "id">;
            return {
              id: d.id,
              name: data.name,
              categoryId: data.categoryId,
              categoryName: data.categoryName,
              price: data.price,
              mrp: data.mrp,
              stock: data.stock,
              description: data.description ?? "",
              images: Array.isArray(data.images) ? data.images : [],
              isActive: !!data.isActive,
            };
          }),
        );
      },
      (err) => {
        console.error("Failed to load products", err);
        toast({
          title: "Failed to load products",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    const catsQ = collection(db, "categories");
    const unsubCats = onSnapshot(
      catsQ,
      (snap) => {
        const all = snap.docs.map((d) => {
          const data = d.data() as Omit<Category, "id">;
          return { id: d.id, name: data.name, isActive: !!data.isActive };
        });

        setCategories(
          all
            .filter((c) => c.isActive)
            .sort((a, b) => String(a.name).localeCompare(String(b.name))),
        );
      },
      (err) => {
        console.error("Failed to load categories", err);
        toast({
          title: "Failed to load categories",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => {
      unsubProducts();
      unsubCats();
    };
  }, []);

  // Sanitize search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeSearchQuery(e.target.value);
    setSearchQuery(sanitized);
  };

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;
    const q = searchQuery.toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, searchQuery]);

  const signCloudinaryUploadLocal = async (folder: string): Promise<CloudinarySignatureResponse> => {
    const baseUrl = import.meta.env.VITE_ORDER_API_URL ?? "";
    const url = `${baseUrl}/api/cloudinary-sign`;

    console.log("Cloudinary signing URL:", url);

    let res: Response;
    try {
      if (!user) throw new Error("Please login again");
      const token = await user.getIdToken();
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ folder }),
      });
    } catch (err) {
      console.error("Signing fetch failed:", err);
      throw new Error("Failed to sign upload. Please try again.");
    }

    if (!res.ok) {
      const text = await res.text();
      console.error("Sign upload failed:", text);
      throw new Error(text || "Failed to sign upload");
    }

    return (await res.json()) as CloudinarySignatureResponse;
  };

  const uploadImagesToCloudinary = async (files: FileList) => {
    const existingCount = selectedImages.length;
    const remaining = Math.max(0, 5 - existingCount);
    const toUpload = Array.from(files).slice(0, remaining);
    if (toUpload.length === 0) return;

    try {
      setIsUploadingImages(true);
      const sig = await signCloudinaryUploadLocal("products");
      const uploadedUrls: string[] = [];

      for (const file of toUpload) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", sig.apiKey);
        formData.append("timestamp", String(sig.timestamp));
        formData.append("signature", sig.signature);
        formData.append("folder", sig.folder);

        const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("Cloudinary upload failed:", text);
          throw new Error(text || "Cloudinary upload failed");
        }

        const json = (await res.json()) as any;
        if (json.error) {
          console.error("Cloudinary error response:", json);
          throw new Error("Cloudinary upload failed");
        }
        if (!json.secure_url) throw new Error("Cloudinary did not return secure_url");
        uploadedUrls.push(json.secure_url);
      }

      setSelectedImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err: any) {
      console.error("Image upload failed", err);
      toast({
        title: "Image upload failed",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingImages(false);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ProductFormData) => {
    const category = categories.find((c) => c.id === data.categoryId);
    if (!category) {
      toast({
        title: "Please select a valid category",
        variant: "destructive",
      });
      return;
    }

    if (isUploadingImages) {
      toast({
        title: "Please wait",
        description: "Images are still uploading",
        variant: "destructive",
      });
      return;
    }

    if (selectedImages.length === 0) {
      toast({
        title: "Image upload failed",
        description: "Please upload at least 1 product image",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      await addDoc(collection(db, "products"), {
        name: data.name,
        categoryId: data.categoryId,
        categoryName: category.name,
        price: data.price,
        mrp: data.mrp,
        stock: data.stock,
        description: data.description ?? "",
        images: selectedImages,
        isActive: data.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast({ title: "Product added" });
      setIsAddDialogOpen(false);
      form.reset();
      setSelectedImages([]);
    } catch (err: any) {
      console.error("Failed to add product", err);
      toast({
        title: "Failed to add product",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const openEdit = (product: Product) => {
    setSelectedProduct(product);
    setSelectedImages(product.images ?? []);
    editForm.reset({
      name: product.name,
      categoryId: product.categoryId,
      price: product.price,
      mrp: product.mrp,
      stock: product.stock,
      description: product.description ?? "",
      isActive: product.isActive,
    });
    setIsEditDialogOpen(true);
  };

  const onEditSubmit = async (data: ProductFormData) => {
    if (!selectedProduct) return;
    const category = categories.find((c) => c.id === data.categoryId);
    if (!category) {
      toast({
        title: "Please select a valid category",
        variant: "destructive",
      });
      return;
    }

    if (isUploadingImages) {
      toast({
        title: "Please wait",
        description: "Images are still uploading",
        variant: "destructive",
      });
      return;
    }

    if (selectedImages.length === 0) {
      toast({
        title: "Image upload failed",
        description: "Please upload at least 1 product image",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      await updateDoc(doc(db, "products", selectedProduct.id), {
        name: data.name,
        categoryId: data.categoryId,
        categoryName: category.name,
        price: data.price,
        mrp: data.mrp,
        stock: data.stock,
        description: data.description ?? "",
        images: selectedImages,
        isActive: data.isActive,
        updatedAt: serverTimestamp(),
      });
      toast({ title: "Product updated" });
      setIsEditDialogOpen(false);
      setSelectedProduct(null);
      editForm.reset();
      setSelectedImages([]);
    } catch (err: any) {
      console.error("Failed to update product", err);
      toast({
        title: "Failed to update product",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (product: Product) => {
    try {
      await updateDoc(doc(db, "products", product.id), {
        isActive: !product.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err: any) {
      console.error("Failed to toggle product", err);
      toast({
        title: "Failed to update product",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsAddDialogOpen(open);
    if (!open) {
      form.reset();
      setSelectedImages([]);
    }
  };

  const handleEditDialogClose = (open: boolean) => {
    setIsEditDialogOpen(open);
    if (!open) {
      editForm.reset();
      setSelectedProduct(null);
      setSelectedImages([]);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-2xl font-bold text-foreground">Products</h1>
          <p className="mt-1 text-muted-foreground">Manage your product inventory</p>
        </motion.div>

        <Dialog open={isAddDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">Add New Product</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter product name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="mrp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>MRP (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="sm:col-span-2">
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Enter product description" rows={3} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Product Images</Label>
                    <div className="mt-1.5 flex flex-wrap gap-3">
                      {selectedImages.map((img, index) => (
                        <div key={index} className="relative h-20 w-20 rounded-lg overflow-hidden group">
                          <img src={img} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-5 w-5 text-white" />
                          </button>
                        </div>
                      ))}
                      <label className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-accent transition-colors cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          disabled={isUploadingImages || selectedImages.length >= 5}
                          onChange={(e) => {
                            if (e.target.files) void uploadImagesToCloudinary(e.target.files);
                            e.target.value = "";
                          }}
                        />
                        <Upload className="h-6 w-6 text-muted-foreground" />
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Upload up to 5 images. First image will be the main image.</p>
                  </div>
                  <div className="sm:col-span-2">
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border border-border p-4">
                          <div>
                            <FormLabel>Active</FormLabel>
                            <p className="text-sm text-muted-foreground">Product will be visible to users</p>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => handleDialogClose(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving || isUploadingImages}>Save Product</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogClose}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">Edit Product</DialogTitle>
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="grid gap-4 py-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <FormField
                      control={editForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter product name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={editForm.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editForm.control}
                    name="mrp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>MRP (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="sm:col-span-2">
                    <FormField
                      control={editForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Enter product description" rows={3} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Label>Product Images</Label>
                    <div className="mt-1.5 flex flex-wrap gap-3">
                      {selectedImages.map((img, index) => (
                        <div key={index} className="relative h-20 w-20 rounded-lg overflow-hidden group">
                          <img src={img} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-5 w-5 text-white" />
                          </button>
                        </div>
                      ))}
                      <label className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-accent transition-colors cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          disabled={isUploadingImages || selectedImages.length >= 5}
                          onChange={(e) => {
                            if (e.target.files) void uploadImagesToCloudinary(e.target.files);
                            e.target.value = "";
                          }}
                        />
                        <Upload className="h-6 w-6 text-muted-foreground" />
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Upload up to 5 images. First image will be the main image.</p>
                  </div>

                  <div className="sm:col-span-2">
                    <FormField
                      control={editForm.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border border-border p-4">
                          <div>
                            <FormLabel>Active</FormLabel>
                            <p className="text-sm text-muted-foreground">Product will be visible to users</p>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => handleEditDialogClose(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving || isUploadingImages}>Save Changes</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search & Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mt-6"
      >
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search products..."
            value={searchQuery}
            onChange={handleSearchChange}
            maxLength={100}
            className="pl-10"
          />
        </div>
      </motion.div>

      {/* Products Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="mt-6 rounded-lg border border-border bg-card overflow-hidden"
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Product Name</TableHead>
              <TableHead className="font-semibold">Category</TableHead>
              <TableHead className="font-semibold">Stock</TableHead>
              <TableHead className="font-semibold">Price</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  No products found.
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product, index) => (
                <motion.tr
                  key={product.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="group hover:bg-muted/30 transition-colors"
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 overflow-hidden rounded-lg bg-muted shrink-0">
                        <img
                          src={product.images?.[0] || ""}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="line-clamp-1">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{product.categoryName}</Badge>
                  </TableCell>
                  <TableCell>{product.stock}</TableCell>
                  <TableCell className="font-display font-semibold text-accent">
                    ₹{product.price.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        product.isActive
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Switch
                        checked={product.isActive}
                        onCheckedChange={() => toggleActive(product)}
                        aria-label="Toggle Active"
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(product)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </motion.tr>
              ))
            )}
          </TableBody>
        </Table>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminProducts;
