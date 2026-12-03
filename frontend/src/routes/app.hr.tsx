import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/app/ModulePage";
import { CalendarClock, IndianRupee, Users } from "lucide-react";

export const Route = createFileRoute("/app/hr")({
  component: () => (
    <ModulePage
      title="HR & Payroll"
      subtitle="Employees, attendance, leaves, payroll and PF/ESI."
      kpis={[
        { label: "Employees", value: "248", delta: "+4" },
        { label: "Present today", value: "221" },
        { label: "Payroll (Nov)", value: "₹86.4L", delta: "+2.1%" },
        { label: "Attrition YTD", value: "6.4%", trend: "down", delta: "-1.1pp" },
      ]}
      cards={[
        { icon: Users, title: "Employee master", desc: "Documents, KYC and organograms." },
        { icon: CalendarClock, title: "Attendance", desc: "Geo + face + biometric." },
        { icon: IndianRupee, title: "Payroll", desc: "Tax slabs, PF, ESI, bonuses." },
      ]}
      columns={["Emp ID", "Name", "Department", "Role", "Status"]}
      rows={[
        {
          "Emp ID": "AV-0184",
          Name: "Priya Menon",
          Department: "Finance",
          Role: "Sr. Accountant",
          Status: "Active",
        },
        {
          "Emp ID": "AV-0201",
          Name: "Vikas Rao",
          Department: "Sales",
          Role: "Regional Head",
          Status: "Active",
        },
        {
          "Emp ID": "AV-0219",
          Name: "Nisha M.",
          Department: "CRM",
          Role: "Manager",
          Status: "Active",
        },
        {
          "Emp ID": "AV-0142",
          Name: "Amit Khanna",
          Department: "Ops",
          Role: "Warehouse Lead",
          Status: "Active",
        },
      ]}
    />
  ),
});
