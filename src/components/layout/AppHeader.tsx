import Image from "next/image";
import { ChartLine, TrendingUp, LayoutDashboard, ListChecks, Table2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";

export function AppHeader() {
  return (
    <header className="app-header">
      <PageContainer>
        <div className="flex items-center gap-3">
          <Image src="/icon.svg" alt="" width={32} height={32} unoptimized />
          <span className="brand">Pulse</span>
          <span className="context">Operations</span>
        </div>
        <nav aria-label="Dashboard">
          <a href="#content">
            <LayoutDashboard aria-hidden />
            Overview
          </a>
          <a href="#attention">
            <TrendingUp aria-hidden />
            Needs attention
          </a>
          <a href="#trends">
            <ChartLine aria-hidden />
            Trends
          </a>
          <a href="#breakdown">
            <Table2 aria-hidden />
            Services
          </a>
          <a href="#notes">
            <ListChecks aria-hidden />
            Data notes
          </a>
        </nav>
      </PageContainer>
    </header>
  );
}
