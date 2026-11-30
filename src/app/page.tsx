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
        <div className="min-h-screen bg-[#F1EAE0] flex items-center justify-center p-6">
          <div className="bento-card px-7 py-6 text-center space-y-2">
            <div className="font-serif text-xl font-bold text-[#2A444A]">
              Hogar Liz &amp; Fabián
            </div>
            <p className="text-xs text-[#5A6568]">Cargando tu panel todo-en-uno...</p>
          </div>
        </div>
      }
    >
      <DynamicAppLoader />
    </Suspense>
  );
}
