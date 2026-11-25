"use client"

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Product } from "@/components/admin/product/ProductFormContainer";
import { getProductImages } from "@/lib/product-images";
import {
  getAdminProducts,
  getProductRelationships,
  orderedRelatedProductIds,
  replaceProductRelationships,
  searchAvailableProducts,
} from "@/lib/product-relationships";
import {
  SectionPanel,
  SectionPanelContent,
  SectionPanelDescription,
  SectionPanelHeader,
  SectionPanelTitle,
} from "@/components/ui/SectionPanel"

function RelatedProductImage({ productId, title }: { productId: string; title: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProductImages(productId)
      .then((images) => {
        if (!cancelled) setUrl((images.find((image) => image.isPrimary) ?? images[0])?.imageUrl ?? null);
      })
      .catch(() => { /* Images are optional in this list. */ });
    return () => { cancelled = true; };
  }, [productId]);

  return url
    ? <img src={url} alt="" className="size-14 shrink-0 rounded-md bg-muted object-cover" />
    : <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground" aria-label={`No image for ${title}`}>No image</div>;
}

function SortableRelatedProduct({ id, index, disabled, children }: {
  id: string; index: number; disabled: boolean; children: ReactNode;
}) {
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({ id, index, disabled });
  return <li ref={ref} className={`flex min-w-0 flex-wrap items-center gap-3 rounded-lg border p-3 sm:flex-nowrap ${isDragSource ? "opacity-60 ring-2 ring-primary" : ""} ${isDropTarget ? "border-primary ring-2 ring-primary" : ""}`}>
    <Button ref={handleRef} type="button" variant="ghost" size="icon-sm" disabled={disabled} className="touch-none cursor-grab active:cursor-grabbing" aria-label={`Drag to reorder related product ${index + 1}`} title="Drag to reorder"><GripVertical /></Button>
    {children}
  </li>;
}

export function ProductRelationships({ productId }: { productId: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dirty = draftIds.length !== savedIds.length || draftIds.some((id, index) => id !== savedIds[index]);

  useEffect(() => {
    let cancelled = false;
    setEditing(false);
    setQuery("");
    setModalError(null);
    setLoading(true);
    setLoaded(false);
    setError(null);
    setNotice(null);
    Promise.all([getAdminProducts(), getProductRelationships(productId)])
      .then(([loadedProducts, relationships]) => {
        if (cancelled) return;
        const ids = orderedRelatedProductIds(relationships);
        setProducts(loadedProducts);
        setSavedIds(ids);
        setDraftIds(ids);
        setLoaded(true);
        setError(null);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load related products.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [productId]);

  useEffect(() => {
    if (!editing || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editing, dirty]);

  const productsById = new Map(products.map((product) => [product.id, product]));
  const results = searchAvailableProducts(products, query, productId, draftIds);

  function openEditor() {
    if (!loaded || loading || error) return;
    setDraftIds([...savedIds]);
    setQuery("");
    setModalError(null);
    setNotice(null);
    setEditing(true);
  }

  function closeEditor() {
    if (savingRef.current) return;
    setEditing(false);
    setDraftIds([...savedIds]);
    setQuery("");
    setModalError(null);
  }

  async function refresh() {
    if (editing || savingRef.current) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const [loadedProducts, relationships] = await Promise.all([
        getAdminProducts(), getProductRelationships(productId),
      ]);
      const ids = orderedRelatedProductIds(relationships);
      setProducts(loadedProducts);
      setSavedIds(ids);
      setDraftIds(ids);
      setLoaded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not refresh related products.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!editing || !dirty || savingRef.current || loading || !loaded) return;
    savingRef.current = true;
    setSaving(true);
    setModalError(null);
    setNotice(null);
    const requestedIds = [...draftIds];
    try {
      await replaceProductRelationships(productId, requestedIds);
      const confirmed = orderedRelatedProductIds(await getProductRelationships(productId));
      if (confirmed.length !== requestedIds.length || confirmed.some((id, index) => id !== requestedIds[index])) {
        throw new Error("The saved relationships differ from your selection. Refresh and review them.");
      }
      setSavedIds(confirmed);
      setDraftIds(confirmed);
      setEditing(false);
      setQuery("");
      setNotice("Related products saved.");
    } catch (cause) {
      setModalError(cause instanceof Error ? cause.message : "Could not save related products.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function move(index: number, offset: number) {
    const target = index + offset;
    if (savingRef.current || target < 0 || target >= draftIds.length) return;
    setDraftIds((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setModalError(null);
  }

  return (
    <>
      <SectionPanel>
        <SectionPanelHeader>
          <SectionPanelTitle
            tailButton={
              <Button type="button" variant="outline" size="sm" disabled={editing || saving || loading}
                onClick={() => void refresh()} aria-label="Refresh related products">
                <RefreshCw className="size-4" /> Refresh
              </Button>
            }
          >Related Products</SectionPanelTitle>
        </SectionPanelHeader>

        <SectionPanelContent>
          {loading && <p className="text-sm text-muted-foreground" role="status">Loading related products...</p>}
          {error && <p className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</p>}
          {!loading && loaded && <>
            <div className="flex justify-center">
              <Button variant="link" disabled={!!error} onClick={openEditor}>
                <Plus className="size-4" />
                {savedIds.length ? "Manage related products" : "Add related products"}
              </Button>
            </div>
            {savedIds.length === 0
              ? <p className="rounded-lg bg-muted p-6 text-center text-sm text-muted-foreground">No related products yet.</p>
              : <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedIds.map((id, index) => {
                  const product = productsById.get(id);
                  return <li key={id} className="flex min-w-0 items-center gap-3 rounded-lg border p-3">
                    {product
                      ? <RelatedProductImage productId={id} title={product.title} />
                      : <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">No image</div>}
                    <div className="min-w-0">
                      <p className="truncate font-medium" title={product?.title ?? id}>{product?.title ?? "Product unavailable"}</p>
                      <p className="truncate text-xs text-muted-foreground">{product?.slug ?? id}</p>
                      <p className="text-xs text-muted-foreground">Position {index + 1}</p>
                    </div>
                  </li>;
                })}
              </ol>}
          </>}
        </SectionPanelContent>
      </SectionPanel>

      <Dialog open={editing} onOpenChange={(open) => { if (!open) closeEditor(); }} disablePointerDismissal>
        <DialogContent showDialogFooter={false} showCloseButton={false} className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Manage related products</DialogTitle></DialogHeader>
          {modalError && <p className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{modalError}</p>}

          <div>
            <label htmlFor={`related-search-${productId}`} className="text-sm font-medium">Search products</label>
            <Input id={`related-search-${productId}`} className="mt-2" type="search" value={query} disabled={saving}
              placeholder="Search by title or slug" onChange={(event) => setQuery(event.target.value)} />
            {query.trim() && <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-lg border p-2" aria-label="Available products">
              {results.length === 0 && <p className="p-2 text-sm text-muted-foreground">No available products match your search.</p>}
              {results.map((product) => <div key={product.id} className="flex min-w-0 items-center justify-between gap-2 rounded-md p-2 hover:bg-muted">
                <div className="min-w-0"><p className="truncate text-sm font-medium">{product.title}</p><p className="truncate text-xs text-muted-foreground">{product.slug}</p></div>
                <Button type="button" variant="secondary" size="sm" disabled={saving} aria-label={`Add ${product.title}`}
                  onClick={() => { setDraftIds((current) => current.includes(product.id) ? current : [...current, product.id]); setModalError(null); }}>
                  <Plus className="size-4" /> Add
                </Button>
              </div>)}
            </div>}
          </div>

          <div className="min-h-0">
            <h3 className="font-medium">Selected products</h3>
            {draftIds.length === 0 && <p className="mt-3 rounded-lg bg-muted p-6 text-center text-sm text-muted-foreground">No products selected yet. Search above to add one.</p>}
            {draftIds.length > 0 && <DragDropProvider onDragEnd={(event) => {
              if (event.canceled || savingRef.current) return;
              const source = event.operation.source;
              if (!isSortable(source) || source.initialIndex === source.index) return;
              setDraftIds((current) => {
                const next = [...current];
                const [moved] = next.splice(source.initialIndex, 1);
                next.splice(source.index, 0, moved);
                return next;
              });
              setModalError(null);
            }}>
              <ol className="mt-3 space-y-2">
                {draftIds.map((id, index) => {
                  const product = productsById.get(id);
                  return <SortableRelatedProduct key={id} id={id} index={index} disabled={saving}>
                    {product && <RelatedProductImage productId={id} title={product.title} />}
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{product?.title ?? "Product unavailable"}</p><p className="break-all text-xs text-muted-foreground">{product?.slug ?? id}</p><p className="text-xs text-muted-foreground">Position {index + 1}</p></div>
                    <div className="flex flex-wrap gap-1">
                      <Button type="button" variant="ghost" size="icon-sm" disabled={saving || index === 0} aria-label={`Move ${product?.title ?? id} up`} onClick={() => move(index, -1)}><ArrowUp /></Button>
                      <Button type="button" variant="ghost" size="icon-sm" disabled={saving || index === draftIds.length - 1} aria-label={`Move ${product?.title ?? id} down`} onClick={() => move(index, 1)}><ArrowDown /></Button>
                      <Button type="button" variant="outline" size="sm" disabled={saving} aria-label={`Remove ${product?.title ?? id}`}
                        onClick={() => { setDraftIds((current) => current.filter((candidate) => candidate !== id)); setModalError(null); }}><Trash2 /> Remove</Button>
                    </div>
                  </SortableRelatedProduct>;
                })}
              </ol>
            </DragDropProvider>}
          </div>

          <div className="sticky bottom-0 -mx-4 -mb-4 flex justify-end gap-2 border-t bg-popover p-4">
            <Button type="button" variant="outline" disabled={saving} onClick={closeEditor}>Cancel</Button>
            <Button type="button" disabled={!dirty || saving} onClick={() => void save()}>{saving ? "Saving..." : "Save related products"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
