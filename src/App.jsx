import React, {useState} from "react";
import DataTable from "./components/DataTable";
import {users as initialUsers} from "./data/dummyData";
import {userTableConfig} from "./configs/userTable";

export default function App(){
 const [users,setUsers]=useState(initialUsers);
 const [message,setMessage]=useState("");
 const notify=(text)=>{setMessage(text);setTimeout(()=>setMessage(""),2200);};
 return <main className="min-h-screen p-4 sm:p-6 lg:p-10">
   <div className="mx-auto max-w-7xl">
    <div className="mb-6">
      <p className="text-sm font-medium text-slate-500">Reusable service</p>
      <h1 className="text-2xl font-bold tracking-tight">Configurable DataTable</h1>
      <p className="mt-1 text-sm text-slate-500">Search, filters, sorting, column visibility, actions, pagination and keyboard navigation.</p>
    </div>
    {message&&<div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
    <DataTable config={userTableConfig} data={users}
      onView={row=>notify(`Viewing ${row.name}`)}
      onEdit={row=>notify(`Updated ${row.name}`)}
      onBulkEdit={(ids, changes)=>notify(`Bulk updated ${ids.length} records (${Object.keys(changes).join(", ")})`)}
      onDelete={row=>{setUsers(current=>current.filter(x=>x.id!==row.id));notify(`${row.name} deleted`);}}
    />
    <div className="mt-6 rounded-xl border bg-white p-5">
      <h2 className="font-semibold">Keyboard navigation</h2>
      <p className="mt-2 text-sm text-slate-500">Click outside inputs, then use ↑ ↓ ← → to move the table focus. Press Enter to view the focused row.</p>
    </div>
   </div>
 </main>
}