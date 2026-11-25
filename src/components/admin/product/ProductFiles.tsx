import { useEffect, useRef, useState, type ReactNode } from "react";
import { File as FileIcon, FileUp, GripVertical, RefreshCw, Trash2 } from "lucide-react";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AttachmentFile } from "@/components/ui/AttachmentFile";
import { OrderChangeConfirmation } from "@/components/ui/OrderChangeConfirmation";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  acceptedProductFileExtensions, deleteProductFile, getProductFiles, reorderProductFiles, supportedProductFileLabel, uploadProductFile, validateProductFile,
  ProductFileApiError,
  type AdminProductFile,
} from "@/lib/product-files";
import {
  SectionPanel,
  SectionPanelContent,
  SectionPanelDescription,
  SectionPanelFooter,
  SectionPanelHeader,
  SectionPanelTitle,
} from "@/components/ui/SectionPanel"

type Stage = "pending" | "authorizing" | "uploading" | "confirming" | "failed";
type QueuedFile = { id: number; file: File; preview?: string | null; stage: Stage; error?: string };

const labels: Record<Stage, string> = {
  pending: "Pending", authorizing: "Requesting authorization", uploading: "Uploading to R2",
  confirming: "Confirming", failed: "Failed",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

function queueKey(file: File): string {
  return `${file.name}\u0000${file.size}\u0000${file.lastModified}`;
}

function SortableFile({ file, index, disabled, children, className }: { file: AdminProductFile; index: number; disabled: boolean; children: ReactNode; className?: string }) {
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({ id: file.id, index, disabled });
  return <div ref={ref} className={`overflow-hidden rounded-lg border ${className} ${isDragSource ? "opacity-60 ring-2 ring-primary" : ""} ${isDropTarget ? "border-primary ring-2 ring-primary" : ""}`}>
    <div className="flex justify-end border-b bg-muted/40 px-2 py-1">
      <Button ref={handleRef} type="button" variant="ghost" size="icon-sm" disabled={disabled} className="touch-none cursor-grab active:cursor-grabbing" aria-label={`Drag to reorder ${file.displayName}`} title="Drag to reorder">
        <GripVertical className="size-4" />
      </Button>
    </div>
    <div className="flex items-start p-4 gap-1">
      {children}
    </div>
  </div>;
}

export function ProductFiles({ productId }: { productId: string }) {
  const [files, setFiles] = useState<AdminProductFile[]>([]);
  const [savedOrder, setSavedOrder] = useState<string[]>([]);
  const [draftOrder, setDraftOrder] = useState<string[]>([]);
  const [orderSaving, setOrderSaving] = useState(false);
  const orderSavingRef = useRef(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isBatchActive, setIsBatchActive] = useState(false);
  const batchActive = useRef(false);
  const activeUploads = useRef(new Set<number>());
  const nextId = useRef(0);
  const queuedKeys = useRef(new Set<string>());
  const previews = useRef(new Set<string>());
  const [fileToDelete, setFileToDelete] = useState<AdminProductFile | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = useRef(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const orderPending = draftOrder.length === savedOrder.length && draftOrder.some((id, index) => id !== savedOrder[index]);
  const filesById = new Map(files.map((file) => [file.id, file]));
  const displayedFiles = draftOrder.map((id) => filesById.get(id)).filter((file): file is AdminProductFile => file !== undefined);

  async function refresh() {
    setLoading(true);
    try {
      const result = await getProductFiles(productId);
      const sorted = result.sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id));
      const ids = sorted.map((file) => file.id);
      setFiles(sorted);
      setSavedOrder(ids);
      setDraftOrder(ids);
      setOrderError(null);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load files. Try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, [productId]);
  useEffect(() => () => { previews.current.forEach(URL.revokeObjectURL); }, []);

  async function saveOrder() {
    if (!orderPending || orderSavingRef.current || batchActive.current || deleting.current) return;
    orderSavingRef.current = true;
    setOrderSaving(true);
    setOrderError(null);
    setNotice(null);
    try {
      await reorderProductFiles(productId, draftOrder);
      setFiles((current) => current.map((file) => ({ ...file, displayOrder: draftOrder.indexOf(file.id) })));
      setSavedOrder([...draftOrder]);
      setNotice("File order saved.");
    } catch (error) {
      setOrderError(error instanceof ProductFileApiError && error.status === 400
        ? "The file list changed. Discard this order, refresh the files, and try again."
        : error instanceof Error ? error.message : "Could not save file order. Try again.");
    } finally {
      orderSavingRef.current = false;
      setOrderSaving(false);
    }
  }

  function changeItem(id: number, update: Partial<QueuedFile>) {
    setQueue((current) => current.map((item) => item.id === id ? { ...item, ...update } : item));
  }

  function addFiles(selected: FileList | File[]) {
    const added: QueuedFile[] = [];
    for (const file of Array.from(selected)) {
      const key = queueKey(file);
      if (queuedKeys.current.has(key)) continue;
      queuedKeys.current.add(key);
      const preview = /\.(png|svg)$/i.test(file.name) ? URL.createObjectURL(file) : undefined;
      if (preview) previews.current.add(preview);
      const error = validateProductFile(file);
      added.push({ id: nextId.current++, file, preview, stage: error ? "failed" : "pending", ...(error ? { error } : {}) });
    }
    if (added.length > 0) setQueue((current) => [...current, ...added]);
  }

  function discardQueuedFile(item: QueuedFile) {
    setQueue((current) => current.filter((queued) => queued.id !== item.id));
    queuedKeys.current.delete(queueKey(item.file));
    if (item.preview) {
      previews.current.delete(item.preview);
      URL.revokeObjectURL(item.preview);
    }
  }

  function removeQueuedFile(item: QueuedFile) {
    if (batchActive.current || activeUploads.current.has(item.id)) return;
    discardQueuedFile(item);
  }

  async function process(item: QueuedFile): Promise<boolean> {
    const validationError = validateProductFile(item.file);
    if (validationError || activeUploads.current.has(item.id)) return false;
    activeUploads.current.add(item.id);
    changeItem(item.id, { stage: "authorizing", error: undefined });
    try {
      const confirmed = await uploadProductFile(productId, item.file, (stage) => changeItem(item.id, { stage }));
      discardQueuedFile(item);
      setFiles((current) => [...current.filter((file) => file.id !== confirmed.id), confirmed]);
      setSavedOrder((current) => current.includes(confirmed.id) ? current : [...current, confirmed.id]);
      setDraftOrder((current) => current.includes(confirmed.id) ? current : [...current, confirmed.id]);
      setNotice(`“${confirmed.displayName}” was uploaded.`);
      return true;
    } catch (error) {
      changeItem(item.id, { stage: "failed", error: error instanceof Error ? error.message : "Upload failed. Try again." });
      return false;
    } finally {
      activeUploads.current.delete(item.id);
    }
  }

  async function uploadPending() {
    if (batchActive.current || deleting.current || orderPending || orderSavingRef.current || loading || loadError) return;
    batchActive.current = true;
    setIsBatchActive(true);
    setNotice(null);
    let succeeded = false;
    try {
      for (const item of queue.filter((file) => file.stage === "pending")) {
        if (await process(item)) succeeded = true;
      }
      if (succeeded) await refresh();
    } finally {
      batchActive.current = false;
      setIsBatchActive(false);
    }
  }

  async function retry(item: QueuedFile) {
    if (batchActive.current || deleting.current || orderPending || orderSavingRef.current || loading || loadError || validateProductFile(item.file)) return;
    batchActive.current = true;
    setIsBatchActive(true);
    setNotice(null);
    try {
      if (await process(item)) await refresh();
    } finally {
      batchActive.current = false;
      setIsBatchActive(false);
    }
  }

  async function confirmDelete() {
    if (!fileToDelete || deleting.current || batchActive.current || orderPending || orderSavingRef.current) return;
    const target = fileToDelete;
    deleting.current = true;
    setDeletingId(target.id);
    setDeleteError(null);
    try {
      await deleteProductFile(productId, target.id);
      setFiles((current) => current.filter((file) => file.id !== target.id));
      setFileToDelete(null);
      setNotice(`“${target.displayName}” was deleted.`);
      await refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete the file. Try again.");
    } finally {
      deleting.current = false;
      setDeletingId(null);
    }
  }

  return (
    <>
    <SectionPanel>
      <SectionPanelHeader>
        <SectionPanelTitle
          tailButton={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBatchActive || deletingId !== null || orderPending || orderSaving}
              onClick={() => void refresh()}
              aria-label="Refresh product files"
            >
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          }>
            Files
        </SectionPanelTitle>
          <SectionPanelDescription>
            {supportedProductFileLabel} · maximum 50 MB per file
          </SectionPanelDescription>
      </SectionPanelHeader>

      <SectionPanelContent>
        <AttachmentFile
          accept={acceptedProductFileExtensions}
          buttonLabel="Select files"
          description="Drag files here or select them from your computer."
          disabled={isBatchActive || deletingId !== null || orderPending || orderSaving}
          icon={<FileUp className="size-8 text-muted-foreground" />}
          onFiles={addFiles}
          onUpload={() => void uploadPending()}
          uploadDisabled={isBatchActive || deletingId !== null || orderPending || orderSaving || loading || !!loadError || !queue.some((item) => item.stage === "pending")}
          queue={queue}
          preview={(item) => item.preview}
          statusLabel={(item) => labels[item.stage]}
          sizeLabel={(item) => formatSize(item.file.size)}
          retry={{
            show: (item) => item.stage === "failed" && !validateProductFile(item.file),
            disabled: () => isBatchActive || deletingId !== null || orderPending || orderSaving || loading || !!loadError,
            onClick: (item) => void retry(item),
          }}
          remove={{
            show: (item) => !activeUploads.current.has(item.id),
            disabled: () => isBatchActive || orderSaving,
            onClick: removeQueuedFile,
          }}
        />
        <OrderChangeConfirmation
          pending={orderPending}
          saving={orderSaving}
          itemLabel="file"
          onDiscard={() => { setDraftOrder([...savedOrder]); setOrderError(null); }}
          onSave={() => void saveOrder()}
        />
        <div>
          {notice && <p role="status" className="mt-3 rounded-lg border border-border p-3 text-sm">{notice}</p>}
          {orderError && <p role="alert" className="mt-3 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{orderError}</p>}
          {loading && <p className="mt-3 text-sm text-muted-foreground">Loading files...</p>}
          {loadError && <p role="alert" className="mt-3 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{loadError}</p>}
          {!loading && !loadError && files.length === 0 && <p className="mt-3 rounded-lg bg-muted p-6 text-center text-sm text-muted-foreground">No files yet. Upload the first file above.</p>}
          {displayedFiles.length > 0 && <DragDropProvider onDragEnd={(event) => {
            if (event.canceled || orderSavingRef.current || batchActive.current || deleting.current) return;
            const source = event.operation.source;
            if (!isSortable(source) || source.initialIndex === source.index) return;
            setDraftOrder((current) => {
              const next = [...current];
              const [moved] = next.splice(source.initialIndex, 1);
              next.splice(source.index, 0, moved);
              return next;
            });
            setOrderError(null);
            setNotice(null);
          }}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayedFiles.map((file, index) =>
              <SortableFile
                key={file.id}
                file={file}
                index={index}
                disabled={loading || orderSaving || isBatchActive || deletingId !== null}
              >
                <FileIcon className="size-16 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="flex flex-col gap-4 flex-1 overflow-hidden">
                  <div>
                    <div className="truncate font-medium" title={file.displayName}>{file.displayName}</div>
                    <div className="truncate text-sm text-muted-foreground" title={file.fileName}>{file.fileName} · {file.format.toUpperCase()} · {formatSize(file.fileSizeBytes)}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-medium">Order {index + 1}</p>
                    <div className="flex-auto">
                      <Badge variant="secondary">{file.availabilityStatus}</Badge>
                    </div>
                    <Button type="button" variant="outline" size="sm" disabled={deletingId !== null || isBatchActive || orderPending || orderSaving}
                      aria-label={`Delete ${file.displayName}`} onClick={() => { setDeleteError(null); setFileToDelete(file); }}>
                      <Trash2 className="size-4" />Delete
                    </Button>
                  </div>
                </div>
              </SortableFile>)}
            </div>
          </DragDropProvider>}
        </div>
      </SectionPanelContent>
    </SectionPanel>





      <AlertDialog open={fileToDelete !== null} onOpenChange={(open) => { if (!open && !deleting.current) { setFileToDelete(null); setDeleteError(null); } }}>
        <AlertDialogContent className="bg-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product file?</AlertDialogTitle>
            <AlertDialogDescription>Delete <strong>“{fileToDelete?.displayName}”</strong> from this product? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingId !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deletingId !== null} onClick={() => void confirmDelete()}>
              {deletingId !== null ? "Deleting..." : "Delete file"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
