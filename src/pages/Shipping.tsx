import Layout from "@/components/layout/Layout";

const Shipping = () => {
  return (
    <Layout>
      <div className="container max-w-6xl py-8 lg:py-12">
        <div className="space-y-8">
          {/* Page Title */}
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              Shipping & Delivery Policy
            </h1>
            <p className="mt-2 text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Delivery Area */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Delivery Area</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                <strong>We currently deliver only to Mundra, Gujarat (Pincode: 370421).</strong>
              </p>
              <p>
                Orders placed from locations outside this delivery area will not be accepted. If you attempt to place an order from outside Mundra, you will be notified during checkout that delivery is not available to your location.
              </p>
              <p>
                We reserve the right to modify our delivery area in the future. Any changes will be updated on our website.
              </p>
            </div>
          </section>

          {/* Delivery Timelines */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Delivery Timelines</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Standard delivery timelines are as follows:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>In-Stock Products:</strong> 1-2 business days from order confirmation</li>
                <li><strong>Special Orders:</strong> 3-5 business days, subject to supplier availability</li>
                <li><strong>Service Requests:</strong> Scheduling is confirmed by phone within 24 hours of request submission</li>
              </ul>
              <p>
                Delivery times are estimates and may vary based on stock availability, weather conditions, or unforeseen circumstances. We will keep you informed of any delays.
              </p>
            </div>
          </section>

          {/* Shipping Charges */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Shipping Charges</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Delivery charges are calculated as follows:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Orders above ₹5,000:</strong> Free delivery</li>
                <li><strong>Orders below ₹5,000:</strong> ₹150 delivery charge</li>
              </ul>
              <p>
                Delivery charges are displayed during checkout before order confirmation. The final order total includes all applicable delivery charges.
              </p>
            </div>
          </section>

          {/* Order Tracking */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Order Tracking</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                Once your order is placed, you can track its status through:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>My Orders:</strong> Log in to your account and visit "My Orders" to view order status</li>
                <li><strong>Order Status Updates:</strong> You will receive updates when your order is confirmed, dispatched, and out for delivery</li>
                <li><strong>Phone Contact:</strong> Our delivery team will contact you on the provided phone number before delivery</li>
              </ul>
            </div>
          </section>

          {/* Failed Delivery Attempts */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Failed Delivery Attempts</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                If delivery is attempted but fails due to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Unavailable recipient at the provided address</li>
                <li>Incorrect or incomplete address</li>
                <li>Recipient refusing delivery</li>
              </ul>
              <p>
                We will contact you to reschedule delivery. A maximum of 2 re-delivery attempts will be made. If delivery cannot be completed after multiple attempts, the order may be cancelled, and refund will be processed as per our Refund & Cancellation Policy.
              </p>
            </div>
          </section>

          {/* Damaged During Transit */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Damaged During Transit</h2>
            <div className="space-y-3 text-muted-foreground leading-relaxed">
              <p>
                While we take care in packaging products for safe delivery, if you receive a damaged product:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Do not accept delivery if damage is visible before accepting</li>
                <li>Contact us immediately (within 24 hours) with photographs of the damaged product and packaging</li>
                <li>We will arrange for replacement or refund as per our Refund & Cancellation Policy</li>
              </ul>
              <p>
                Claims for transit damage must be reported within 24 hours of delivery for processing.
              </p>
            </div>
          </section>

          {/* Contact for Delivery Issues */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">Contact for Delivery Issues</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you experience any issues with delivery or have questions about your order, please contact us:
            </p>
            <div className="bg-card p-6 rounded-lg border border-border space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">Shri Vishwakarma Radiator</strong></p>
              <p>Zero point Circle, Nana Kapaya, Mundra, Kutch – 370421, Gujarat, India</p>
              <p>Phone: +91 94996 67884, +91 73856 89102</p>
              <p>Email: support@shrivishwakarmaradiator.com</p>
              <p className="mt-3 text-sm">Please provide your order ID for faster assistance.</p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Shipping;

