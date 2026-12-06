import MainLayout from "../layouts/MainLayout";
import DoubtsWorkspace from "../components/DoubtsWorkspace";

export default function DoubtsPage() {
  return (
    <MainLayout>
      <DoubtsWorkspace mode="student" />
    </MainLayout>
  );
}
