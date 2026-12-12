
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import CustomerDetailsContent from "../components/customerdetails/CustomerDetailsContent";
import "../components/customerdetails/customerdetails.css";
function CustomerDetails() {
  return (
    <div className="cd-layout">
      <aside className="cd-sidebar">
        <Sidebar />
      </aside>

      <main className="cd-main">
        <div className="cd-topbar-wrap">
          <Topbar />
        </div>

        <CustomerDetailsContent />
      </main>
    </div>
  );
}

export default CustomerDetails;
