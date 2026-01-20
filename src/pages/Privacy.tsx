import Layout from "@/components/layout/Layout";

const Privacy = () => {
  return (
    <Layout>
      <div className="container max-w-6xl py-8 lg:py-12">
        <div className="space-y-8">
          {/* Page Title */}
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-2 text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Introduction */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Introduction</h2>
            <p className="text-muted-foreground leading-relaxed">
              At Shri Vishwakarma Radiator, we are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, store, and protect your data when you use our website and services.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              By using our services, you agree to the collection and use of information in accordance with this policy. We value your trust and handle your data with the utmost care.
            </p>
          </section>

          {/* Information We Collect */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Information We Collect</h2>
            <p className="text-muted-foreground leading-relaxed">
              We collect the following types of information to provide and improve our services:
            </p>
            <div className="space-y-3 ml-4">
              <div>
                <h3 className="font-semibold text-foreground mb-1">Personal Details</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>Name and full contact information</li>
                  <li>Phone number (required for order communication)</li>
                  <li>Delivery address (for order fulfillment)</li>
                  <li>Email address (if provided)</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Order & Service Request Data</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>Order history, items purchased, and payment details</li>
                  <li>Service request information (vehicle type, service requirements, preferred dates)</li>
                  <li>Order status and delivery information</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Authentication Information</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>Firebase Authentication credentials (managed securely by Firebase)</li>
                  <li>User account preferences and profile information</li>
                </ul>
              </div>
            </div>
          </section>

          {/* How We Use Your Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">How We Use Your Information</h2>
            <p className="text-muted-foreground leading-relaxed">
              We use the collected information for the following purposes:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Order Fulfillment:</strong> Processing and delivering your orders, managing inventory, and handling COD transactions</li>
              <li><strong>Service Requests:</strong> Scheduling and managing radiator repair and servicing requests</li>
              <li><strong>Customer Support:</strong> Responding to your enquiries, resolving issues, and providing assistance</li>
              <li><strong>Communication:</strong> Sending order updates, service confirmations, and important notices</li>
              <li><strong>Account Management:</strong> Maintaining your user account and order history</li>
            </ul>
          </section>

          {/* Data Storage & Security */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Data Storage & Security</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Your data is stored securely using industry-standard platforms:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Firebase Firestore:</strong> All order, service request, and user account data is stored in Firebase Firestore with appropriate security rules</li>
                <li><strong>Cloudinary:</strong> Product images only - no personal information is stored in Cloudinary</li>
              </ul>
              <p>
                We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the Internet or electronic storage is 100% secure.
              </p>
            </div>
          </section>

          {/* Sharing of Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Sharing of Information</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Shri Vishwakarma Radiator does not sell, trade, or rent your personal information to third parties.
              </p>
              <p>
                We may share your information only in the following circumstances:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Logistics Partners:</strong> Delivery address and contact details may be shared with delivery personnel for order fulfillment</li>
                <li><strong>Service Providers:</strong> Information may be shared with service technicians for completing service requests</li>
                <li><strong>Legal Requirements:</strong> If required by law or in response to valid legal requests</li>
              </ul>
            </div>
          </section>

          {/* Cookies & Tracking */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Cookies & Tracking</h2>
            <p className="text-muted-foreground leading-relaxed">
              Our website uses basic cookies and local storage to maintain your session, store cart information, and improve your browsing experience. These are essential for the website to function properly. We do not use third-party tracking or advertising cookies.
            </p>
          </section>

          {/* User Rights */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Your Rights</h2>
            <p className="text-muted-foreground leading-relaxed">
              You have the right to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>View Your Data:</strong> Access your order history and service requests through your account dashboard</li>
              <li><strong>Request Data Deletion:</strong> Contact us to request deletion of your personal information</li>
              <li><strong>Update Information:</strong> Modify your profile and address information at any time</li>
              <li><strong>Account Deletion:</strong> Request deletion of your account and associated data</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed">
              To exercise these rights, please contact us using the information provided in the Contact section below.
            </p>
          </section>

          {/* Updates to Privacy Policy */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Updates to Privacy Policy</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated revision date. We encourage you to review this policy periodically to stay informed about how we protect your information.
            </p>
          </section>

          {/* Contact Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Contact Information</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you have any questions, concerns, or requests regarding this Privacy Policy or your personal data, please contact us:
            </p>
            <div className="bg-card p-6 rounded-lg border border-border space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">Shri Vishwakarma Radiator</strong></p>
              <p>Zero point Circle, Nana Kapaya, Mundra, Kutch – 370421, Gujarat, India</p>
              <p>Phone: +91 94996 67884, +91 73856 89102</p>
              <p>Email: support@shrivishwakarmaradiator.com</p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Privacy;

