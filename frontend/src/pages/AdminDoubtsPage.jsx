import AdminLayout from "../layouts/AdminLayout";
import DoubtsWorkspace from "../components/DoubtsWorkspace";

export default function AdminDoubtsPage() {
  return (
    <AdminLayout>
      <DoubtsWorkspace mode="faculty" />
    </AdminLayout>
  );
}
