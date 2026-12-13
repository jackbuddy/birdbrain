import { Suspense } from "react";
import PlayRoute from "./PlayRoute";

export default function PlayPage() {
  return (
    <Suspense>
      <PlayRoute />
    </Suspense>
  );
}
