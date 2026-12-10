import { logoutSession } from "@/apis/auth";
import { getDemoDayEvaluationSheet } from "@/apis/demo-day";
import ButtonAILN from "@/components/buttons/ButtonAILN";
import DemoDayEvaluationAILN from "@/components/pages/DemoDayEvaluationAILN";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Borang Penilaian Juri Demo Day",
  robots: { index: false, follow: false },
};

async function switchAccount() {
  "use server";
  await logoutSession();
  redirect("/auth/login?redirectTo=%2Fdemo-day%2Fpenilaian");
}

export default async function DemoDayEvaluationPage() {
  const result = await getDemoDayEvaluationSheet();
  if (result.code === 401) redirect("/auth/login?redirectTo=%2Fdemo-day%2Fpenilaian");
  if (result.success && result.data) return <DemoDayEvaluationAILN sheet={result.data} />;

  const forbidden = result.code === 403;
  return (
    <main className="grid min-h-dvh place-items-center bg-dashboard-bg px-4 py-8">
      <section className="grid w-full max-w-lg justify-items-start gap-4 rounded-lg border border-dashboard-border bg-card-1 p-6">
        <h1 className="text-2xl font-medium">{forbidden ? "Akses khusus juri" : "Borang belum dapat dimuat"}</h1>
        <p className="text-muted-foreground">
          {forbidden ? "Masuk dengan akun LMS yang terdaftar sebagai juri Demo Day." : "Coba muat ulang halaman untuk membuka borang penilaian."}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {forbidden && (
            <form action={switchAccount}>
              <ButtonAILN variant="primary" type="submit">Ganti akun</ButtonAILN>
            </form>
          )}
          <ButtonAILN variant="outline" asChild><Link href="/demo-day">Kembali ke Demo Day</Link></ButtonAILN>
        </div>
      </section>
    </main>
  );
}
