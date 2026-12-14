"use client";

import { useEffect, useState } from "react";
import { ArrowUpCircle, ExternalLink } from "lucide-react";

type Info = { version: string; repoUrl: string; releasesUrl: string; checked: boolean; latest?: string | null; updateAvailable?: boolean; releaseUrl?: string };

export default function VersionInfo({ variant }: { variant: "sidebar" | "footer" }) {
  const [info, setInfo] = useState<Info | null>(null);
  useEffect(() => { fetch("/api/version").then((r) => r.json()).then(setInfo).catch(() => undefined); }, []);
  if (!info) return null;
  const shown = /^\d/.test(info.version) ? `v${info.version}` : info.version;
  if (variant === "sidebar") return <a className="version-link" href={info.releasesUrl} target="_blank" rel="noreferrer noopener" title={`SurPlana ${shown}`}>{shown}{info.updateAvailable && <span className="update-dot" title={`Neue Version ${info.latest} verfügbar`} />}</a>;
  return <span className="version-footer">
    <span>SurPlana {shown}</span>
    <a href={info.repoUrl} target="_blank" rel="noreferrer noopener">GitHub <ExternalLink size={10} /></a>
    {info.updateAvailable ? <a className="update-badge" href={info.releaseUrl ?? info.releasesUrl} target="_blank" rel="noreferrer noopener"><ArrowUpCircle size={11} /> Version {info.latest} verfügbar</a>
      : info.checked && info.latest ? <span className="up-to-date">aktuell</span> : null}
  </span>;
}
