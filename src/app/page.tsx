import { Suspense } from "react";
import { connection } from "next/server";
import AppClient from "@/components/AppClient";
import { loadAppState } from "@/lib/storage";

async function DynamicAppLoader() {
  await connection();
  const { state, storageMode } = await loadAppState();
  return <AppClient initialState={state} initialStorageMode={storageMode} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F3EB] flex items-center justify-center p-6">
          <div className="rounded-2xl bg-[#FFFCF7] border border-[#E6DFD1] px-6 py-5 shadow-xs text-center space-y-2">
            <div className="font-serif text-xl font-bold text-[#2C463F]">
              Líder &amp; Plan Sano
            </div>
            <p className="text-xs text-[#5F6B64]">Cargando tu lista de compras y catálogo...</p>
          </div>
        </div>
      }
    >
      <DynamicAppLoader />
    </Suspense>
  );
}
