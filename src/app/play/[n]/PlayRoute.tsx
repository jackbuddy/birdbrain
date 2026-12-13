"use client";

import { useParams } from "next/navigation";
import Game from "@/components/Game";

export default function PlayRoute() {
  const { n } = useParams<{ n: string }>();
  const number = /^\d{1,5}$/.test(n) ? Number(n) : -1;
  return <Game key={number} number={number} />;
}
