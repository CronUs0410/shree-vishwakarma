import Layout from "@/components/layout/Layout";

const Terms = () => {
  return (
    <Layout>
      <div className="container max-w-6xl py-8 lg:py-12">
        <div className="space-y-8">
          {/* Page Title */}
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              Terms & Conditions
            </h1>
            <p className="mt-2 text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Acceptance of Terms */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              By accessing and using the Shri Vishwakarma Radiator website and services, you accept and agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, you must not use our services.
            </p>
          </section>

          {/* Services Offered */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Services Offered</h2>
            <p className="text-muted-foreground leading-relaxed">
              Shri Vishwakarma Radiator provides the following services:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Products:</strong> Sale of truck and bus radiators, spare parts, coolants, and engine oils</li>
              <li><strong>Repairs:</strong> Professional radiator repair services including leak fixing, core replacement, and cleaning</li>
              <li><strong>Service Requests:</strong> Scheduled servicing and maintenance for radiator systems</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed">
              All services are subject to availability and our service capacity at the time of request.
            </p>
          </section>

          {/* User Responsibilities */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">User Responsibilities</h2>
            <p className="text-muted-foreground leading-relaxed">
              As a user of our services, you agree to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Provide accurate and complete information when placing orders or making service requests</li>
              <li>Maintain the security of your account credentials</li>
              <li>Use our services only for lawful purposes</li>
              <li>Not attempt to manipulate prices, stock, or order systems</li>
              <li>Respect intellectual property rights and not copy or misuse website content</li>
            </ul>
          </section>

          {/* Pricing & Payments */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Pricing & Payments</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                All prices displayed on our website are in Indian Rupees (₹) and are subject to change without prior notice.
              </p>
              <p>
                <strong>Payment Method:</strong> We currently accept Cash on Delivery (COD) only. Payment is required at the time of delivery.
              </p>
              <p>
                Delivery charges, if applicable, will be added to the order total as shown during checkout.
              </p>
            </div>
          </section>

          {/* Order Acceptance & Cancellation */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Order Acceptance & Cancellation</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Placing an order on our website constitutes an offer to purchase. We reserve the right to accept or reject any order based on stock availability, delivery area limitations, or other business reasons.
              </p>
              <p>
                Orders can be cancelled before dispatch by contacting us. Once an order has been dispatched for delivery, cancellation may not be possible. Please refer to our Refund & Cancellation Policy for detailed information.
              </p>
            </div>
          </section>

          {/* Delivery Limitations */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Delivery Limitations</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                <strong>Delivery Area:</strong> We currently deliver only to Mundra, Gujarat (Pincode: 370421). Orders placed from outside this area will not be accepted.
              </p>
              <p>
                Delivery timelines and charges are communicated during checkout and may vary based on product availability and service schedules.
              </p>
            </div>
          </section>

          {/* Service Request Disclaimer */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Service Request Disclaimer</h2>
            <p className="text-muted-foreground leading-relaxed">
              Service requests are subject to scheduling and availability. We will contact you to confirm service dates and provide estimates. Final service charges may vary based on actual work required after inspection.
            </p>
          </section>

          {/* Intellectual Property */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed">
              All content on this website, including text, images, logos, and product descriptions, is the property of Shri Vishwakarma Radiator and is protected by copyright and other intellectual property laws. You may not reproduce, distribute, or use any content without our prior written permission.
            </p>
          </section>

          {/* Limitation of Liability */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Limitation of Liability</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                To the maximum extent permitted by law, Shri Vishwakarma Radiator shall not be liable for any indirect, incidental, special, or consequential damages arising from the use of our services or products.
              </p>
              <p>
                Our liability is limited to the value of the product or service purchased. We are not responsible for any damage to vehicles or equipment beyond what is covered by standard warranty terms.
              </p>
            </div>
          </section>

          {/* Governing Law */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Governing Law</h2>
            <p className="text-muted-foreground leading-relaxed">
              These Terms & Conditions are governed by the laws of India. Any disputes arising from these terms or use of our services shall be subject to the exclusive jurisdiction of the courts in Kutch, Gujarat, India.
            </p>
          </section>

          {/* Contact Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Contact Information</h2>
            <p className="text-muted-foreground leading-relaxed">
              For any questions or concerns regarding these Terms & Conditions, please contact us:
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

export default Terms;

