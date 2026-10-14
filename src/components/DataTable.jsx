import {useEffect, useMemo, useRef, useState} from "react";
import {Search, SlidersHorizontal, Columns3, ChevronUp, ChevronDown, ChevronsUpDown, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, X, Check, Edit3, GripVertical, EyeOff, RotateCcw} from "lucide-react";

const cls="border border-slate-200 rounded-lg bg-white";
const statusClass={Active:"bg-emerald-50 text-emerald-700",Inactive:"bg-slate-100 text-slate-600",Pending:"bg-amber-50 text-amber-700"};

const themePresets = {
  default: {
    header: "bg-slate-50 text-slate-600",
    footer: "bg-white text-slate-500",
    toolbar: "bg-white text-slate-900",
  },
  dark: {
    header: "bg-slate-900 text-slate-100",
    footer: "bg-slate-900 text-slate-300",
    toolbar: "bg-slate-900 text-slate-100",
  },
  indigo: {
    header: "bg-indigo-900 text-indigo-100",
    footer: "bg-indigo-50 text-indigo-800",
    toolbar: "bg-indigo-50/50 text-indigo-900",
  },
  emerald: {
    header: "bg-emerald-900 text-emerald-100",
    footer: "bg-emerald-50 text-emerald-800",
    toolbar: "bg-emerald-50/50 text-emerald-900",
  },
  slate: {
    header: "bg-slate-800 text-slate-100",
    footer: "bg-slate-100 text-slate-700",
    toolbar: "bg-slate-100 text-slate-800",
  },
  blue: {
    header: "bg-blue-900 text-blue-100",
    footer: "bg-blue-50 text-blue-800",
    toolbar: "bg-blue-50/50 text-blue-900",
  }
};

export default function DataTable({config,data=[],onView,onEdit,onDelete,onBulkEdit}) {
 const storageKey = `table_cols_${config.id || config.title || "default"}`;

 const [rows,setRows]=useState(data);
 const [search,setSearch]=useState("");
 const [filters,setFilters]=useState({});
 const [sort,setSort]=useState({key:null,dir:null});
 const [page,setPage]=useState(1);
 const [pageSize,setPageSize]=useState(config.pageSize||10);

 const [visible, setVisible] = useState(() => {
   try {
     const saved = localStorage.getItem(`${storageKey}_visible`);
     if (saved) return JSON.parse(saved);
   } catch (e) {}
   return Object.fromEntries(config.columns.map((c) => [c.key, c.visible !== false]));
 });

 const [columnOrder, setColumnOrder] = useState(() => {
   try {
     const saved = localStorage.getItem(`${storageKey}_order`);
     if (saved) return JSON.parse(saved);
   } catch (e) {}
   return config.columns.map((c) => c.key);
 });

 const [columnWidths, setColumnWidths] = useState(() => {
   try {
     const saved = localStorage.getItem(`${storageKey}_widths`);
     if (saved) return JSON.parse(saved);
   } catch (e) {}
   return Object.fromEntries(config.columns.map((c) => [c.key, c.width || 160]));
 });

 const [resizingCol, setResizingCol] = useState(null);
 const [draggedCol,setDraggedCol]=useState(null);
 const [dragOverCol,setDragOverCol]=useState(null);
 const [selected,setSelected]=useState([]);
 const [confirm,setConfirm]=useState(null);
 const [columnOpen,setColumnOpen]=useState(false);
 const [filterOpen,setFilterOpen]=useState(false);
 const [focus,setFocus]=useState({row:0,col:0});
 const [editingId,setEditingId]=useState(null);
 const [editForm,setEditForm]=useState({});
 const [isBulkEditing,setIsBulkEditing]=useState(false);
 const [bulkEditColumns,setBulkEditColumns]=useState([]);
 const [bulkEditData,setBulkEditData]=useState({});
 const [actionFocusIndex,setActionFocusIndex]=useState(1);

 const tableRef=useRef(null);
 const filterRef=useRef(null);
 const columnRef=useRef(null);
 const searchRef=useRef(null);

 useEffect(() => {
   if (config.searchable && searchRef.current) {
     searchRef.current.focus();
   }
 }, [config.searchable]);

 useEffect(() => {
   const handleClickOutside = (e) => {
     if (filterRef.current && !filterRef.current.contains(e.target)) {
       setFilterOpen(false);
     }
     if (columnRef.current && !columnRef.current.contains(e.target)) {
       setColumnOpen(false);
     }
   };
   document.addEventListener("mousedown", handleClickOutside);
   return () => document.removeEventListener("mousedown", handleClickOutside);
 }, []);

 useEffect(()=>setRows(data),[data]);
 useEffect(()=>setPage(1),[search,filters,pageSize]);

 useEffect(() => {
   try {
     localStorage.setItem(`${storageKey}_order`, JSON.stringify(columnOrder));
   } catch (e) {}
 }, [columnOrder, storageKey]);

 useEffect(() => {
   try {
     localStorage.setItem(`${storageKey}_visible`, JSON.stringify(visible));
   } catch (e) {}
 }, [visible, storageKey]);

 useEffect(() => {
   try {
     localStorage.setItem(`${storageKey}_widths`, JSON.stringify(columnWidths));
   } catch (e) {}
 }, [columnWidths, storageKey]);

 const resetColumnLayout = () => {
   const defaultOrder = config.columns.map((c) => c.key);
   const defaultVisible = Object.fromEntries(config.columns.map((c) => [c.key, c.visible !== false]));
   const defaultWidths = Object.fromEntries(config.columns.map((c) => [c.key, c.width || 160]));
   setColumnOrder(defaultOrder);
   setVisible(defaultVisible);
   setColumnWidths(defaultWidths);
   try {
     localStorage.removeItem(`${storageKey}_order`);
     localStorage.removeItem(`${storageKey}_visible`);
     localStorage.removeItem(`${storageKey}_widths`);
   } catch (e) {}
 };

 const handleResizeMouseDown = (e, colKey) => {
   e.preventDefault();
   e.stopPropagation();
   const startX = e.clientX;
   const startWidth = columnWidths[colKey] || 160;

   const onMouseMove = (moveEvent) => {
     const deltaX = moveEvent.clientX - startX;
     const newWidth = Math.max(70, startWidth + deltaX);
     setColumnWidths((prev) => ({ ...prev, [colKey]: newWidth }));
   };

   const onMouseUp = () => {
     document.removeEventListener("mousemove", onMouseMove);
     document.removeEventListener("mouseup", onMouseUp);
     setResizingCol(null);
   };

   setResizingCol(colKey);
   document.addEventListener("mousemove", onMouseMove);
   document.addEventListener("mouseup", onMouseUp);
 };

 const columns = useMemo(() => {
   const colMap = Object.fromEntries(config.columns.map((c) => [c.key, c]));
   return columnOrder
     .map((key) => colMap[key])
     .filter((c) => c && visible[c.key]);
 }, [config.columns, columnOrder, visible]);

 const editableColumns=useMemo(
   ()=>config.columns.filter(c=>c.editable!==false),
   [config.columns]
 );

 const getColumnOptions=(col)=>{
   if(col.options) return col.options;
   const filter=config.filters?.find(f=>f.key===col.key);
   if(filter?.options){
     return filter.options.filter(o=>o.value!=="all").map(o=>o.value);
   }
   return null;
 };

   const allowColumnOrdering = config.columnordering !== false && config.columnOrdering !== false;
   const allowDropColumn = allowColumnOrdering && config.dropcolumn !== false && config.dropColumn !== false;
   const allowColumnWidth = config.columnwidth !== false && config.columnWidth !== false && config.resizable !== false && config.columnResizing !== false;
   const isSelectable = config.selectable !== false && config.checkbox !== false && config.checkboxes !== false && config.selection !== false && (config.selectable || config.checkbox || config.checkboxes || config.selection || false);
   const showPagination = config.pagination !== false;
   const showTopPagination = showPagination && Boolean(config.topPagination || config.toppagination || config.paginationTop);
   const showBottomPagination = showPagination && config.bottomPagination !== false;

   const themeConfig = config.theme;
   const isThemePreset = typeof themeConfig === "string" && themePresets[themeConfig];

   const headerThemeClass = config.headerTheme ||
     (typeof themeConfig === "object" ? themeConfig.header : null) ||
     (isThemePreset ? themePresets[themeConfig].header : "bg-slate-50 text-slate-600");

   const footerThemeClass = config.footerTheme ||
     (typeof themeConfig === "object" ? themeConfig.footer : null) ||
     (isThemePreset ? themePresets[themeConfig].footer : "bg-white text-slate-500");

   const toolbarThemeClass = config.toolbarTheme ||
     (typeof themeConfig === "object" ? themeConfig.toolbar : null) ||
     (isThemePreset ? themePresets[themeConfig].toolbar : "bg-white");

   // Table Width & Height configurations
   const tableWidthRaw = config.tableWidth ?? config.tablewidth ?? config.width;
   const tableHeightRaw = config.tableHeight ?? config.tableheight ?? config.height;

   const tableWidthStyle = tableWidthRaw && tableWidthRaw !== "auto" && tableWidthRaw !== true
     ? (typeof tableWidthRaw === "number" ? `${tableWidthRaw}px` : tableWidthRaw)
     : "100%";

   const isVerticalScrollRequested = Boolean(
     config.tabledatavertivallscroll || config.tableDataVerticalScroll || config.verticalScroll
   );

   const tableHeightStyle = tableHeightRaw && tableHeightRaw !== "auto" && tableHeightRaw !== true
     ? (typeof tableHeightRaw === "number" ? `${tableHeightRaw}px` : tableHeightRaw)
     : (isVerticalScrollRequested ? "320px" : null);

   const allowVerticalScroll = config.tabledatavertivallscroll !== false &&
     config.tableDataVerticalScroll !== false &&
     config.verticalScroll !== false &&
     Boolean(isVerticalScrollRequested || tableHeightStyle);

   const allowHorizontalScroll = config.tabledatahorizontalscroll !== false &&
     config.tableDataHorizontalScroll !== false &&
     config.horizontalScroll !== false;

  const handleDragStart = (e, key) => {
    if (!allowColumnOrdering) return;
    setDraggedCol(key);
    e.dataTransfer.setData("text/plain", key);
    e.dataTransfer.effectAllowed = "move";
  };

 const handleDragOver = (e, key) => {
   e.preventDefault();
   if (!allowDropColumn) return;
   e.dataTransfer.dropEffect = "move";
   if (dragOverCol !== key) {
     setDragOverCol(key);
   }
 };

 const handleDropOnColumn = (e, targetKey) => {
   e.preventDefault();
   e.stopPropagation();
   const sourceKey = e.dataTransfer.getData("text/plain") || draggedCol;
   if (sourceKey && sourceKey !== targetKey) {
     setColumnOrder((prev) => {
       const newOrder = [...prev];
       const fromIdx = newOrder.indexOf(sourceKey);
       const toIdx = newOrder.indexOf(targetKey);
       if (fromIdx !== -1 && toIdx !== -1) {
         newOrder.splice(fromIdx, 1);
         newOrder.splice(toIdx, 0, sourceKey);
       }
       return newOrder;
     });
   }
   setDraggedCol(null);
   setDragOverCol(null);
 };

 const handleHideColumn = (key) => {
   if (!key) return;
   setVisible((prev) => {
     const count = Object.values(prev).filter(Boolean).length;
     if (count <= 1) return prev;
     return { ...prev, [key]: false };
   });
   setDraggedCol(null);
   setDragOverCol(null);
 };

 const filtered=useMemo(()=>{
   let r=[...rows];
   if(search.trim()){
     const q=search.toLowerCase();
     const keys=config.columns.filter(c=>c.searchable!==false).map(c=>c.key);
     r=r.filter(x=>keys.some(k=>String(x[k]??"").toLowerCase().includes(q)));
   }
   Object.entries(filters).forEach(([key,val])=>{if(val&&val!=="all") r=r.filter(x=>String(x[key])===String(val));});
   if(sort.key){
     r.sort((a,b)=>{
       const av=String(a[sort.key]??"").toLowerCase(), bv=String(b[sort.key]??"").toLowerCase();
       const cmp=av.localeCompare(bv,undefined,{numeric:true});
       return sort.dir==="asc"?cmp:-cmp;
     });
   }
   return r;
 },[rows,search,filters,sort,config.columns]);

 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
 const safePage=Math.min(page,totalPages);
 const pageRows=filtered.slice((safePage-1)*pageSize,safePage*pageSize);

 const targetIds = useMemo(() => {
   if (selected.length > 0) return selected;
   return pageRows.filter(r=>r&&r.id).map(r => r.id);
 }, [selected, pageRows]);

 const changeSort=(key)=>{
   if(sort.key!==key) return setSort({key,dir:"asc"});
   if(sort.dir==="asc") return setSort({key,dir:"desc"});
   setSort({key:null,dir:null});
 };
 const toggleAll=(checked)=>setSelected(checked?pageRows.filter(r=>r&&r.id).map(r=>r.id):[]);
 const toggleRow=(id)=>setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);

 const startInlineEdit=(row)=>{
   setEditingId(row.id);
   setEditForm({...row});
 };

 const cancelInlineEdit=()=>{
   setEditingId(null);
   setEditForm({});
 };

 const saveInlineEdit=()=>{
   setRows(prev=>prev.map(r=>r.id===editingId?editForm:r));
   onEdit?.(editForm);
   setEditingId(null);
   setEditForm({});
 };

 const startBulkEditMode = () => {
   const initialData = {};
   const idsToEdit = selected.length > 0 ? selected : pageRows.map(r => r.id);
   rows.forEach(r => {
     if (idsToEdit.includes(r.id)) {
       initialData[r.id] = { ...r };
     }
   });
   setBulkEditData(initialData);
   setBulkEditColumns(editableColumns.map(c => c.key));
   setIsBulkEditing(true);
 };

 const cancelBulkEditMode = () => {
   setIsBulkEditing(false);
   setBulkEditData({});
   setBulkEditColumns([]);
 };

 const saveBulkEditMode = () => {
   const idsToEdit = selected.length > 0 ? selected : pageRows.map(r => r.id);
   setRows(prev =>
     prev.map(r => (idsToEdit.includes(r.id) ? (bulkEditData[r.id] || r) : r))
   );
   onBulkEdit?.(idsToEdit, bulkEditData);
   setIsBulkEditing(false);
   setBulkEditData({});
   setBulkEditColumns([]);
 };

 const deleteRow=()=>{
   setRows(r=>r.filter(x=>x.id!==confirm.id));
   setSelected(s=>s.filter(x=>x!==confirm.id));
   setConfirm(null);
   onDelete?.(confirm);
 };

 const exportCSV=()=>{
   const header=columns.map(c=>c.label).join(",");
   const body=filtered.map(r=>columns.map(c=>`"${String(r[c.key]??"").replaceAll('"','""')}"`).join(",")).join("\n");
   const blob=new Blob([header+"\n"+body],{type:"text/csv"});
   const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="table-export.csv"; a.click(); URL.revokeObjectURL(a.href);
 };

  useEffect(() => {
    const onKey = (e) => {
      if (!config.keyboardNavigation || !pageRows.length) return;

      const active = document.activeElement;
      const isTextEditing =
        active &&
        (["TEXTAREA"].includes(active.tagName) ||
          (active.tagName === "INPUT" && active.type !== "checkbox") ||
          active.tagName === "SELECT");

      if (isTextEditing) return;

      const hasActions = Boolean(config.actions?.view || config.actions?.edit || config.actions?.delete);
      const actionsColIndex = columns.length + (isSelectable ? 1 : 0);
      const totalCols = columns.length + (isSelectable ? 1 : 0) + (hasActions ? 1 : 0);

      const activeCell = active?.closest("[data-cell]");
      let curRow = focus.row;
      let curCol = focus.col;
      if (activeCell) {
        const attr = activeCell.getAttribute("data-cell");
        if (attr) {
          const parts = attr.split("-").map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            curRow = parts[0];
            curCol = parts[1];
          }
        }
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextRow = Math.min(pageRows.length - 1, curRow + 1);
        setFocus({ row: nextRow, col: curCol });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevRow = Math.max(-1, curRow - 1);
        setFocus({ row: prevRow, col: curCol });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (hasActions && curCol === actionsColIndex) {
          const targetCell = tableRef.current?.querySelector(`[data-cell="${curRow}-${curCol}"]`);
          const focusables = targetCell ? Array.from(targetCell.querySelectorAll("button")) : [];
          if (actionFocusIndex < focusables.length - 1) {
            setActionFocusIndex((idx) => idx + 1);
            return;
          }
        }
        const nextCol = Math.min(totalCols - 1, curCol + 1);
        setFocus({ row: curRow, col: nextCol });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (hasActions && curCol === actionsColIndex && actionFocusIndex > 0) {
          setActionFocusIndex((idx) => idx - 1);
          return;
        }
        const prevCol = Math.max(0, curCol - 1);
        setFocus({ row: curRow, col: prevCol });
      } else if (e.key === "Enter" || e.key === " ") {
        if (curRow === -1) {
          if (isSelectable && curCol === 0) {
            e.preventDefault();
            toggleAll(pageRows.length > 0 && !pageRows.filter(r=>r&&r.id).every(r => selected.includes(r.id)));
          } else {
            const dataColIdx = isSelectable ? curCol - 1 : curCol;
            const targetCol = columns[dataColIdx];
            if (targetCol && targetCol.sortable) {
              e.preventDefault();
              changeSort(targetCol.key);
            }
          }
        } else {
          const currentRow = pageRows[curRow];
          if (currentRow && currentRow.id) {
            if (active && (active.type === "checkbox" || active.tagName === "BUTTON")) {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                active.click();
              }
            } else if (isSelectable && curCol === 0) {
              e.preventDefault();
              toggleRow(currentRow.id);
            } else if (hasActions && curCol === actionsColIndex) {
              e.preventDefault();
              startInlineEdit(currentRow);
            } else if (e.key === "Enter") {
              e.preventDefault();
              onView?.(currentRow);
            }
          }
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [config.keyboardNavigation, pageRows, columns, focus, actionFocusIndex, toggleRow, toggleAll, changeSort, onView, isSelectable, selected]);

  useEffect(() => {
    if (!config.keyboardNavigation || !tableRef.current) return;
    if (document.activeElement === searchRef.current) return;

    const targetCell = tableRef.current.querySelector(`[data-cell="${focus.row}-${focus.col}"]`);
    if (targetCell) {
      const focusables = Array.from(targetCell.querySelectorAll("input, button, select"));
      if (focusables.length > 0) {
        const targetElem = focusables[Math.min(actionFocusIndex, focusables.length - 1)] || focusables[0];
        targetElem.focus();
      } else {
        targetCell.focus();
      }
    }
  }, [focus, actionFocusIndex, config.keyboardNavigation, pageRows]);

  const renderPaginationBar = (position = "bottom") => {
    if (!showPagination) return null;
    if (position === "top" && !showTopPagination) return null;
    if (position === "bottom" && !showBottomPagination) return null;

    const borderClass = position === "top" ? "border-b" : "border-t";

    return (
      <div key={position} className={`flex flex-col gap-3 ${borderClass} border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${footerThemeClass}`}>
        <div className="text-sm opacity-85">
          Showing {filtered.length ? ((safePage - 1) * pageSize + 1) : 0}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
        </div>
        <div className="flex items-center gap-2">
          {config.pageSizeOptions && config.pageSizeOptions.length > 0 && (
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="rounded-lg border border-slate-200/80 bg-white/95 text-slate-800 px-2 py-1.5 text-sm outline-none focus:border-indigo-500"
            >
              {config.pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n}/page
                </option>
              ))}
            </select>
          )}
          <button
            disabled={safePage === 1}
            onClick={() => setPage(1)}
            className="rounded-md border border-slate-200/80 bg-white/90 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent"
            title="First page"
          >
            <ChevronsLeft size={16} />
          </button>
          <button
            disabled={safePage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-200/80 bg-white/90 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent"
            title="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="px-2 text-sm opacity-90">
            Page {safePage} of {totalPages}
          </span>
          <button
            disabled={safePage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-slate-200/80 bg-white/90 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent"
            title="Next page"
          >
            <ChevronRight size={16} />
          </button>
          <button
            disabled={safePage === totalPages}
            onClick={() => setPage(totalPages)}
            className="rounded-md border border-slate-200/80 bg-white/90 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent"
            title="Last page"
          >
            <ChevronsRight size={16} />
          </button>
        </div>
      </div>
    );
  };

 return <div className="space-y-3" style={{ width: tableWidthStyle, maxWidth: "100%" }}>
    <div className={`${cls} p-4 ${toolbarThemeClass}`}>
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div><h2 className="text-lg font-semibold">{config.title}</h2><p className="text-sm text-slate-500">{filtered.length} records</p></div>
      <div className="flex flex-wrap gap-2">
       {Boolean(config.searchable) && <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input ref={searchRef} autoFocus value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search..." className="w-56 rounded-lg border border-slate-200 py-2 pl-9 pr-8 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"/>{search&&<button onClick={()=>{setSearch("");searchRef.current?.focus();}} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={15}/></button>}</div>}
       {Boolean(config.filterable !== false && config.filters && config.filters.length > 0) && <div ref={filterRef} className="relative"><button onClick={()=>setFilterOpen(v=>!v)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><SlidersHorizontal size={16}/>Filter</button>{filterOpen&&<div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border bg-white p-4 shadow-xl">{config.filters?.map(f=><label key={f.key} className="mb-3 block text-sm"><span className="mb-1 block font-medium">{f.label}</span><select value={filters[f.key]||"all"} onChange={e=>setFilters(x=>({...x,[f.key]:e.target.value}))} className="w-full rounded-lg border p-2">{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>)}<button onClick={()=>setFilters({})} className="text-sm font-medium text-slate-600">Clear filters</button></div>}</div>}
       {Boolean(config.columnVisibility) && (
         <div ref={columnRef} className="relative">
           <button onClick={()=>setColumnOpen(v=>!v)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><Columns3 size={16}/>Columns</button>
           {columnOpen&&(
             <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border bg-white p-3.5 shadow-xl">
               <div className="flex items-center justify-between pb-2 mb-2 border-b">
                 <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Columns & Layout</span>
                 <button onClick={resetColumnLayout} className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium" title="Reset default layout"><RotateCcw size={12}/>Reset</button>
               </div>
               <div className="space-y-1 max-h-64 overflow-y-auto">
                 {columnOrder.map((key)=>{
                   const col=config.columns.find(c=>c.key===key);
                   if(!col) return null;
                   const isVis=visible[key]!==false;
                   return (
                     <div
                       key={col.key}
                       draggable={true}
                       onDragStart={(e)=>handleDragStart(e,col.key)}
                       onDragOver={(e)=>handleDragOver(e,col.key)}
                       onDrop={(e)=>handleDropOnColumn(e,col.key)}
                       className={`flex items-center justify-between p-2 text-sm rounded-lg hover:bg-slate-50 cursor-grab active:cursor-grabbing transition-colors ${draggedCol===col.key?"opacity-30 bg-slate-100":""} ${dragOverCol===col.key&&draggedCol!==col.key?"border-l-4 border-l-indigo-600 bg-indigo-50/60":""}`}
                     >
                       <div className="flex items-center gap-2">
                         <span title="Drag to reorder" className="text-slate-300 hover:text-slate-500 cursor-grab"><GripVertical size={14}/></span>
                         <label className="flex items-center gap-2 cursor-pointer select-none">
                           <input type="checkbox" checked={isVis} onChange={()=>setVisible(v=>{const count=Object.values(v).filter(Boolean).length;if(v[col.key]&&count===1)return v;return {...v,[col.key]:!v[col.key]};})} className="rounded text-indigo-600 focus:ring-indigo-500"/>
                           <span className={isVis?"font-medium text-slate-800":"text-slate-400 line-through"}>{col.label}</span>
                         </label>
                       </div>
                       {allowColumnWidth && <span className="text-xs text-slate-400 font-mono">{columnWidths[col.key]||160}px</span>}
                     </div>
                   );
                 })}
               </div>
               <p className="mt-2.5 pt-2 border-t text-[11px] text-slate-400 text-center">
                 {allowColumnOrdering && allowColumnWidth
                   ? "Drag handles to reorder | Drag column edge to resize"
                   : allowColumnOrdering
                   ? "Drag handles to reorder"
                   : allowColumnWidth
                   ? "Drag column edge to resize"
                   : "Column layout options"}
               </p>
             </div>
           )}
         </div>
       )}
       {config.bulkEditable!==false&&editableColumns.length>0&&<button onClick={startBulkEditMode} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${isBulkEditing?"border-indigo-500 bg-indigo-600 text-white":selected.length>0?"border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100":"border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}><Edit3 size={16}/>Bulk Edit{selected.length>0?` (${selected.length})`:""}</button>}
       {config.exportable&&<button onClick={exportCSV} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><Download size={16}/>Export</button>}
      </div>
    </div>
   </div>

    {allowDropColumn && (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }}
        onDrop={(e) => {
          e.preventDefault();
          const key = e.dataTransfer.getData("text/plain") || draggedCol;
          if (key) {
            handleHideColumn(key);
          }
        }}
        className={`transition-all duration-200 overflow-hidden ${
          draggedCol
            ? "max-h-24 opacity-100 my-2"
            : "max-h-0 opacity-0 my-0 pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50 p-3 text-sm font-semibold text-rose-700 shadow-sm">
          <Trash2 size={20} className="text-rose-600 animate-bounce" />
          <span>Drop column header here to hide column <b>{config.columns.find((c) => c.key === draggedCol)?.label}</b></span>
        </div>
      </div>
    )}

    {isBulkEditing && (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Edit3 size={18} className="text-indigo-600" />
            <span className="font-semibold text-slate-900 text-sm">Bulk Edit Mode ({targetIds.length} records):</span>
          </div>
           <div className="flex flex-wrap items-center gap-2">
             <span className="text-xs font-medium text-slate-600">Select columns to edit:</span>
             {editableColumns.map((c) => {
               const isSelected = bulkEditColumns.includes(c.key);
               return (
                 <button
                   key={c.key}
                   type="button"
                   onClick={() => {
                     if (isSelected) {
                       setBulkEditColumns((prev) => prev.filter((k) => k !== c.key));
                     } else {
                       setBulkEditColumns((prev) => [...prev, c.key]);
                     }
                   }}
                   className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border transition-all ${
                     isSelected
                       ? "border-indigo-500 bg-indigo-600 text-white shadow-xs"
                       : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                   }`}
                 >
                   <span className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${isSelected ? "border-white bg-white text-indigo-600" : "border-slate-300 bg-white"}`}>
                     {isSelected && <Check size={10} strokeWidth={3} />}
                   </span>
                   <span>{c.label}</span>
                 </button>
               );
             })}
           </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={cancelBulkEditMode}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <X size={14} className="text-rose-500" />
            Cancel
          </button>
          <button
            onClick={saveBulkEditMode}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm transition-colors"
          >
            <Check size={14} />
            Save
          </button>
        </div>
      </div>
    )}

    <div className={`${cls} overflow-hidden`}>
      {renderPaginationBar("top")}
      <div
        style={{
          maxHeight: tableHeightStyle || undefined,
        }}
        className={`${allowHorizontalScroll ? "overflow-x-auto" : ""} ${
          allowVerticalScroll ? "overflow-y-auto" : ""
        }`}
      >
       <table ref={tableRef} className="min-w-full text-sm table-fixed">
       <thead className={`sticky top-0 z-20 border-b border-slate-200 ${headerThemeClass}`}>
        <tr>
         {isSelectable&&<th data-cell="-1-0" className="w-12 px-4 py-3"><input type="checkbox" checked={pageRows.length>0&&pageRows.every(r=>selected.includes(r.id))} onChange={e=>toggleAll(e.target.checked)} onFocus={() => setFocus({ row: -1, col: 0 })}/></th>}
         {columns.map((c,ci)=>{
           const colIdx = isSelectable ? ci + 1 : ci;
           const isDraggingThis = draggedCol === c.key;
           const isDragOverThis = dragOverCol === c.key && draggedCol !== c.key;
           const width = columnWidths[c.key] || c.width || 160;

           return <th
             key={c.key}
             data-cell={`-1-${colIdx}`}
             style={{ width: `${width}px`, minWidth: `${width}px` }}
             draggable={allowColumnOrdering}
             onDragStart={(e) => handleDragStart(e, c.key)}
             onDragOver={(e) => handleDragOver(e, c.key)}
             onDragLeave={() => setDragOverCol(null)}
             onDrop={(e) => handleDropOnColumn(e, c.key)}
             onDragEnd={() => {
               setDraggedCol(null);
               setDragOverCol(null);
             }}
             aria-sort={sort.key===c.key?sort.dir:"none"}
             className={`group relative whitespace-nowrap px-4 py-3 text-left font-semibold ${allowColumnOrdering ? "cursor-grab active:cursor-grabbing" : ""} transition-colors select-none ${
               isDraggingThis ? "opacity-30 bg-slate-100" : ""
             } ${isDragOverThis ? "border-l-4 border-l-indigo-600 bg-indigo-50/60" : ""}`}
           >
             <div className="flex items-center justify-between gap-1.5 pr-2">
               <div className="flex items-center gap-1.5 overflow-hidden">
                 {allowColumnOrdering && (
                   <span title="Drag header to reorder" className="opacity-60 group-hover:opacity-100 cursor-grab shrink-0">
                     <GripVertical size={14} />
                   </span>
                 )}
                 <button disabled={!c.sortable} onClick={()=>c.sortable&&changeSort(c.key)} className={`flex items-center gap-1 truncate ${c.sortable?"hover:opacity-80":""}`}>
                   <span className="truncate">{c.label}</span>
                   {c.sortable&&(sort.key===c.key?(sort.dir==="asc"?<ChevronUp size={15} className="shrink-0"/>:<ChevronDown size={15} className="shrink-0"/>):<ChevronsUpDown size={15} className="opacity-50 shrink-0"/>)}
                 </button>
               </div>
               <button
                 type="button"
                 title="Hide column"
                 onClick={(e) => {
                   e.stopPropagation();
                   handleHideColumn(c.key);
                 }}
                 className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:text-rose-400 rounded shrink-0"
               >
                 <EyeOff size={13} />
               </button>
             </div>

             {allowColumnWidth && (
               <div
                 draggable={false}
                 onMouseDown={(e) => handleResizeMouseDown(e, c.key)}
                 onDoubleClick={(e) => {
                   e.stopPropagation();
                   setColumnWidths((prev) => ({ ...prev, [c.key]: c.width || 160 }));
                 }}
                 title="Drag to resize column width"
                 className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize group-hover:bg-indigo-300/50 hover:!bg-indigo-500 transition-colors z-10 ${
                   resizingCol === c.key ? "bg-indigo-600 w-1" : ""
                 }`}
               />
             )}
           </th>;
         })}
        {(config.actions?.view||config.actions?.edit||config.actions?.delete)&&<th className={`sticky right-0 top-0 z-30 px-4 py-3 text-right font-semibold w-32 ${headerThemeClass}`}>Actions</th>}
       </tr>
      </thead>
      <tbody>
       {pageRows.filter(r=>r&&r.id).map((row,ri)=>{
        const isEditing = editingId === row.id;
        const isTargetedForBulk = isBulkEditing && targetIds.includes(row.id);

        return <tr key={row.id} className={`border-b last:border-0 ${isEditing||isTargetedForBulk?"bg-indigo-50/20":"hover:bg-slate-50"}`}>
        {isSelectable&&<td data-cell={`${ri}-0`} className="px-4 py-3"><input type="checkbox" checked={selected.includes(row.id)} onChange={()=>toggleRow(row.id)} onFocus={() => setFocus({ row: ri, col: 0 })}/></td>}
        {columns.map((c,ci)=>{
          const colIdx = isSelectable ? ci + 1 : ci;
          const isBulkCellEditable = isTargetedForBulk && bulkEditColumns.includes(c.key) && c.editable !== false;
          const opts = getColumnOptions(c);
          const width = columnWidths[c.key] || c.width || 160;

          const rawVal = row[c.key];
          const strVal = rawVal !== null && rawVal !== undefined ? String(rawVal) : "";
          const isLong = strVal.length > 25;

          return <td key={c.key} data-cell={`${ri}-${colIdx}`} style={{ width: `${width}px`, minWidth: `${width}px` }} className="px-4 py-3 truncate" tabIndex={-1} title={isLong ? strVal : undefined}>
            {isEditing && c.editable !== false ? (
              opts ? (
                <select
                  value={editForm[c.key] ?? ""}
                  onChange={(e) => setEditForm({ ...editForm, [c.key]: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") saveInlineEdit(); if (e.key === "Escape") cancelInlineEdit(); }}
                  className="w-full rounded-md border border-indigo-300 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  {opts.map((o) => {
                    const val = typeof o === "object" ? o.value : o;
                    const lbl = typeof o === "object" ? o.label : o;
                    return <option key={val} value={val}>{lbl}</option>;
                  })}
                </select>
              ) : (
                <input
                  type="text"
                  value={editForm[c.key] ?? ""}
                  onChange={(e) => setEditForm({ ...editForm, [c.key]: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") saveInlineEdit(); if (e.key === "Escape") cancelInlineEdit(); }}
                  className="w-full rounded-md border border-indigo-300 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              )
            ) : isBulkCellEditable ? (
              opts ? (
                <select
                  value={bulkEditData[row.id]?.[c.key] ?? row[c.key] ?? ""}
                  onChange={(e) =>
                    setBulkEditData((prev) => ({
                      ...prev,
                      [row.id]: {
                        ...(prev[row.id] || row),
                        [c.key]: e.target.value,
                      },
                    }))
                  }
                  onKeyDown={(e) => { if (e.key === "Enter") saveBulkEditMode(); if (e.key === "Escape") cancelBulkEditMode(); }}
                  className="w-full rounded-md border border-indigo-400 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  {opts.map((o) => {
                    const val = typeof o === "object" ? o.value : o;
                    const lbl = typeof o === "object" ? o.label : o;
                    return <option key={val} value={val}>{lbl}</option>;
                  })}
                </select>
              ) : (
                <input
                  type="text"
                  value={bulkEditData[row.id]?.[c.key] ?? row[c.key] ?? ""}
                  onChange={(e) =>
                    setBulkEditData((prev) => ({
                      ...prev,
                      [row.id]: {
                        ...(prev[row.id] || row),
                        [c.key]: e.target.value,
                      },
                    }))
                  }
                  onKeyDown={(e) => { if (e.key === "Enter") saveBulkEditMode(); if (e.key === "Escape") cancelBulkEditMode(); }}
                  className="w-full rounded-md border border-indigo-400 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              )
            ) : (
              c.render ? c.render(rawVal,row,ri) : (c.key==="status"?<span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[rawVal]||"bg-slate-100 text-slate-600"}`}>{rawVal}</span>:(isLong ? <span title={strVal}>{strVal.slice(0, 25)}...</span> : strVal))
            )}
          </td>;
        })}
        {(config.actions?.view||config.actions?.edit||config.actions?.delete)&&<td data-cell={`${ri}-${columns.length + (isSelectable ? 1 : 0)}`} className="sticky right-0 bg-white px-4 py-3 w-32 z-10">
          {isEditing ? (
            <div className="flex justify-end gap-1">
              <button title="Save" onClick={saveInlineEdit} className="rounded-md bg-emerald-100 p-2 text-emerald-700 hover:bg-emerald-200"><Check size={16}/></button>
              <button title="Cancel" onClick={cancelInlineEdit} className="rounded-md bg-rose-100 p-2 text-rose-700 hover:bg-rose-200"><X size={16}/></button>
            </div>
          ) : (
            <div className="flex justify-end gap-1">
              {config.actions.view&&<button title="View" onClick={()=>onView?.(row)} onFocus={()=>{setFocus({row:ri,col:columns.length+(isSelectable?1:0)});setActionFocusIndex(0);}} className="rounded-md p-2 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"><Eye size={16}/></button>}
              {config.actions.edit&&<button title="Edit" onClick={()=>startInlineEdit(row)} onFocus={()=>{setFocus({row:ri,col:columns.length+(isSelectable?1:0)});setActionFocusIndex(1);}} className="rounded-md p-2 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"><Pencil size={16}/></button>}
              {config.actions.delete&&<button title="Delete" onClick={()=>setConfirm(row)} onFocus={()=>{setFocus({row:ri,col:columns.length+(isSelectable?1:0)});setActionFocusIndex(2);}} className="rounded-md p-2 text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-400"><Trash2 size={16}/></button>}
            </div>
          )}
        </td>}
       </tr>;
       })}
       {!pageRows.length&&<tr><td colSpan={columns.length+(isSelectable?1:0)+1} className="px-6 py-16 text-center"><div className="font-medium">No records found</div><div className="mt-1 text-sm text-slate-500">Try changing your search or filters.</div></td></tr>}
      </tbody>
     </table>
    </div>

    {renderPaginationBar("bottom")}
   </div>

   {selected.length > 0 && !isBulkEditing && (
     <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">
       <span className="font-medium pl-1">{selected.length} selected</span>
       {config.bulkEditable !== false && editableColumns.length > 0 && (
         <button
           onClick={startBulkEditMode}
           className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors shadow-sm"
         >
           <Edit3 size={14} />
           Bulk Edit
         </button>
       )}
       <button
         onClick={() => setSelected([])}
         className="text-xs text-slate-400 hover:text-white underline pr-1"
       >
         Clear
       </button>
     </div>
   )}

   {confirm&&<div onClick={(e)=>{if(e.target===e.currentTarget)setConfirm(null);}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"><h3 className="text-lg font-semibold">Delete record?</h3><p className="mt-2 text-sm text-slate-500">Are you sure you want to delete <b>{confirm.name}</b>? This action cannot be undone.</p><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setConfirm(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button onClick={deleteRow} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white">Delete</button></div></div></div>}
 </div>
}