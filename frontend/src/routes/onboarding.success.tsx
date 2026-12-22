import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import api from "@/lib/api";
import { ReceiptAnimation } from "@/components/ReceiptAnimation";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/onboarding/success")({ component: Success });

function Success() {
  const [data, setData] = useState<any>(null);
  const { user } = useAuth();

  useEffect(() => {
    api.get("/tailors/profile")
      .then(res => {
        const p = res.data;
        setData({
          name: p?.user?.name || user?.name || "Tailor Arena Member",
          shopName: p?.shopName || "My Atelier",
          address: p?.address ? [p.address.street, p.address.city].filter(Boolean).join(", ") || "Not provided" : "Not provided",
          gstin: p?.gstin || "Not provided",
          phone: p?.user?.phone || user?.phone || "Not provided",
          email: p?.user?.email || user?.email || "Not provided",
          amount: p?.registrationFee || 199,
          txId: "TX-" + Math.floor(1000000 + Math.random() * 9000000)
        });
      })
      .catch(err => {
        console.error(err);
        setData({
          name: user?.name || "New Tailor",
          shopName: "Atelier",
          address: "Pending",
          gstin: "Pending",
          phone: user?.phone || "",
          email: user?.email || "",
          amount: 199,
          txId: "TX-" + Math.floor(1000000 + Math.random() * 9000000)
        });
      });
  }, [user]);

  if (!data) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-[#f4f3ff] text-navy">
        <Loader2 className="h-7 w-7 animate-spin text-gold" />
        <p className="font-display text-lg">Preparing your atelier receipt...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f4f3ff]">
      <ReceiptAnimation data={data} />
    </div>
  );
}

