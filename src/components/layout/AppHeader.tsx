import Image from "next/image";
import { Layers } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";

export function AppHeader() {
  return (
    <header className="app-header">
      <PageContainer>
        <div className="flex items-center gap-3">
          <Image src="/icon.svg" alt="" width={32} height={32} unoptimized />
          <span className="brand">Pulse</span>
          <span className="context">Operations</span>
          <span className="badge ml-auto">
            <Layers size={15} aria-hidden="true" />
            Preview
          </span>
        </div>
      </PageContainer>
    </header>
  );
}
