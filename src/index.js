import DataTable from "./components/DataTable";
import cssText from "./index.css?inline";

if (typeof document !== "undefined") {
  const styleId = "react-flexi-datatable-styles";
  if (!document.getElementById(styleId)) {
    const styleEl = document.createElement("style");
    styleEl.id = styleId;
    styleEl.textContent = cssText;
    document.head.appendChild(styleEl);
  }
}

export default DataTable;
export { DataTable };

