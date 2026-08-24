import { Eye, Pencil, Trash2 } from "lucide-react";

export const userTableConfig = {
  title: "Users",
  theme: "default", // Options: "default", "dark", "indigo", "emerald", "slate", "blue", OR custom object: { header: "...", footer: "...", toolbar: "..." }
  searchable: true,
  filterable: true,
  sortable: true,
  pagination: true,
  topPagination: false,
  columnVisibility: true,
  selectable: true,
  checkbox: true,
  keyboardNavigation: true,
  exportable: true,
  bulkEditable: true,
  pageSize: 5,
  dropcolumn: true,
  columnordering: true,
  columnwidth: true,
  tableWidth: "100%",
  tableHeight: "auto",
  tabledatavertivallscroll: true,
  tabledatahorizontalscroll: true,
  pageSizeOptions: [5, 10, 20],
  filters: [
    {
      key: "status", label: "Status", type: "select", options: [
        { label: "All", value: "all" }, { label: "Active", value: "Active" },
        { label: "Inactive", value: "Inactive" }, { label: "Pending", value: "Pending" }
      ]
    },
    {
      key: "role", label: "Role", type: "select", options: [
        { label: "All", value: "all" }, { label: "Admin", value: "Admin" },
        { label: "Editor", value: "Editor" }, { label: "User", value: "User" }
      ]
    },

  ],
  columns: [
    { key: "name", label: "Name", visible: true, sortable: true, searchable: true, editable: true, },
    { key: "email", label: "Email", visible: true, sortable: true, searchable: true, editable: true },
    { key: "role", label: "Role", visible: true, sortable: true, searchable: true, editable: true, type: "select", options: ["Admin", "Editor", "User"] },
    { key: "status", label: "Status", visible: true, sortable: true, searchable: true, editable: true, type: "select", options: ["Active", "Inactive", "Pending"] },
    { key: "createdAt", label: "Created", visible: true, sortable: true, searchable: false, editable: false },
  ],
  actions: { view: true, edit: true, delete: true }
};