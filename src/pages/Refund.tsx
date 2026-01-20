import Layout from "@/components/layout/Layout";

const Refund = () => {
  return (
    <Layout>
      <div className="container max-w-6xl py-8 lg:py-12">
        <div className="space-y-8">
          {/* Page Title */}
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              Refund & Cancellation Policy
            </h1>
            <p className="mt-2 text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Overview */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Overview</h2>
            <p className="text-muted-foreground leading-relaxed">
              At Shri Vishwakarma Radiator, we strive to ensure customer satisfaction. This policy outlines the terms and conditions for refunds and cancellations of orders and services.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              All refund requests are subject to verification and approval based on the circumstances and our policy guidelines.
            </p>
          </section>

          {/* Product Orders */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Product Orders</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                <strong>COD Orders:</strong> Since we operate on Cash on Delivery (COD), refunds will be processed only in specific cases as outlined below.
              </p>
              <p>
                <strong>Damaged or Wrong Product:</strong> If you receive a damaged, defective, or incorrect product, you must notify us within 24 hours of delivery. We will arrange for product replacement or full refund.
              </p>
              <p>
                To claim a refund for damaged/wrong products, you must provide clear photographs of the product and packaging. Our team will verify the issue before processing the refund.
              </p>
            </div>
          </section>

          {/* Refund Eligibility */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Refund Eligibility</h2>
            <p className="text-muted-foreground leading-relaxed">
              Refunds will be considered in the following cases:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Product received is damaged or defective</li>
              <li>Product received is different from what was ordered</li>
              <li>Order cancelled before dispatch (subject to our cancellation policy)</li>
              <li>Duplicate order placed by mistake (before dispatch)</li>
            </ul>
          </section>

          {/* Non-Refundable Cases */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Non-Refundable Cases</h2>
            <p className="text-muted-foreground leading-relaxed">
              The following are not eligible for refund:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Used Products:</strong> Products that have been installed, used, or damaged by the customer</li>
              <li><strong>Custom Repairs:</strong> Repairs performed on your radiator as these are custom services</li>
              <li><strong>Change of Mind:</strong> Orders cancelled after dispatch due to customer change of mind</li>
              <li><strong>Delayed Reporting:</strong> Damage or defect claims reported more than 24 hours after delivery</li>
              <li><strong>Normal Wear:</strong> Products showing normal wear and tear</li>
            </ul>
          </section>

          {/* Refund Process */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Refund Process</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                To initiate a refund request:
              </p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>Contact us within 24 hours of delivery at our phone numbers or email</li>
                <li>Provide order details and photographs (if applicable)</li>
                <li>Our team will verify your claim and respond within 2-3 business days</li>
                <li>If approved, refund will be processed through bank transfer or cash pickup, as mutually agreed</li>
              </ol>
              <p>
                We reserve the right to inspect the product before approving any refund.
              </p>
            </div>
          </section>

          {/* Cancellation Policy */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Cancellation Policy</h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <div>
                <h3 className="font-semibold text-foreground mb-2">Before Dispatch</h3>
                <p>
                  Orders can be cancelled free of charge before they are dispatched for delivery. Contact us immediately to cancel your order. Cancellation requests will be processed within 24 hours.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-2">After Dispatch</h3>
                <p>
                  Once an order has been dispatched for delivery, cancellation is not possible. You may refuse delivery, but return and refund will be subject to product condition upon return.
                </p>
              </div>
            </div>
          </section>

          {/* Timeframe for Refund */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Timeframe for Refund</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Approved refunds will be processed within 5-7 business days from the date of approval.
              </p>
              <p>
                Refund method (bank transfer or cash pickup) will be communicated during the refund approval process. Please ensure you provide correct bank account details if opting for bank transfer.
              </p>
            </div>
          </section>

          {/* Contact Support */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Contact Support</h2>
            <p className="text-muted-foreground leading-relaxed">
              For refund or cancellation requests, please contact us:
            </p>
            <div className="bg-card p-6 rounded-lg border border-border space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">Shri Vishwakarma Radiator</strong></p>
              <p>Zero point Circle, Nana Kapaya, Mundra, Kutch – 370421, Gujarat, India</p>
              <p>Phone: +91 94996 67884, +91 73856 89102</p>
              <p>Email: support@shrivishwakarmaradiator.com</p>
              <p className="mt-3 text-sm">Please mention your order ID when contacting us for faster processing.</p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Refund;

