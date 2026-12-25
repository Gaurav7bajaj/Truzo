"use client";

import { useEffect } from "react";

function moveMetadata() {
  const nodes = document.body.querySelectorAll(":scope > meta, :scope > title, :scope > link[rel='canonical'], div[hidden] meta, div[hidden] title");
  nodes.forEach((node) => {
    document.head.appendChild(node);
  });
}

export function MetadataToHead() {
  useEffect(() => {
    moveMetadata();
    const observer = new MutationObserver(() => {
      moveMetadata();
      if (document.head.querySelector("meta[name='description']")) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const stop = window.setTimeout(() => observer.disconnect(), 2500);
    return () => {
      observer.disconnect();
      window.clearTimeout(stop);
    };
  }, []);
  return null;
}
