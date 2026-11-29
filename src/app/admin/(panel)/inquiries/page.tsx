import InquiriesBoard from "@/components/admin/InquiriesBoard";
import { adminInquiries } from "@/lib/adminData";

export default async function InquiriesAdmin() {
  const rows = await adminInquiries();
  return <InquiriesBoard initial={rows} />;
}
