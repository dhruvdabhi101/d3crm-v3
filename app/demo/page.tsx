import { ProductDemo } from "@/components/product-demo";
import { publicMetadata } from "@/lib/site/seo";

export const metadata = publicMetadata("Interactive website enquiry CRM demo", "Try the d3CRM inbox, pipeline, assignments, and follow-ups with a fictional agency workspace. No account required.", "/demo");
// The sample dates are counted from today. One hour is new enough, and the page stays quick.
export const revalidate = 3600;

export default function DemoPage() {
  return <ProductDemo today={new Date().toISOString().slice(0, 10)} />;
}
