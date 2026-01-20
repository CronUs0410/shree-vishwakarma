import Layout from "@/components/layout/Layout";
import { useAuth } from "@/contexts/AuthContext";

const Profile = () => {
  const { user, role } = useAuth();

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Profile</h1>
        <div className="mt-6 rounded-xl bg-card p-6 shadow-soft">
          <div className="text-sm text-muted-foreground">Email</div>
          <div className="mt-1 font-medium text-foreground">{user?.email}</div>
          <div className="mt-4 text-sm text-muted-foreground">Role</div>
          <div className="mt-1 font-medium text-foreground">{role ?? "user"}</div>
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
