'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/velora/ui-bits'
import { cn } from '@/lib/utils'
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
  type AdminCategory,
} from './hooks'
import { AdminPanel, PanelEmpty, PanelError, TableSkeleton, fieldLabel, tableHeadLabel } from './bits'

// ---------- category form dialog ----------

function CategoryForm({ category, onDone }: { category: AdminCategory | null; onDone: () => void }) {
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const [name, setName] = useState(category?.name ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? '')

  const pending = create.isPending || update.isPending

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) return toast.error('Category name needs at least 2 characters.')
    if (category) {
      update.mutate(
        { id: category.id, body: { name: trimmed, description: description.trim(), imageUrl: imageUrl.trim() } },
        { onSuccess: onDone }
      )
    } else {
      create.mutate(
        { name: trimmed, description: description.trim(), imageUrl: imageUrl.trim() },
        { onSuccess: onDone }
      )
    }
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-1.5">
        <Label htmlFor="cat-name" className={fieldLabel}>Name</Label>
        <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Shorts" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cat-desc" className={fieldLabel}>Description (optional)</Label>
        <Textarea
          id="cat-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What belongs in this category…"
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cat-img" className={fieldLabel}>Image URL (optional)</Label>
        <Input id="cat-img" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="/images/categories/shorts.jpg" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending} className="uppercase tracking-wider">
          {pending && <Spinner className="size-4" />}
          {category ? 'Save Category' : 'Create Category'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CategoryFormDialog({
  category,
  open,
  onOpenChange,
}: {
  category: AdminCategory | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="headline text-xl tracking-wide uppercase">
            {category ? 'Edit Category' : 'New Category'}
          </DialogTitle>
          <DialogDescription>
            {category ? `Update “${category.name}”.` : 'Group products under a new heading.'}
          </DialogDescription>
        </DialogHeader>
        {open && <CategoryForm key={category ? category.id : 'new'} category={category} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

// ---------- categories tab ----------

export function CategoriesTab() {
  const { data, isLoading, isError, error } = useAdminCategories()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminCategory | null>(null)
  const [deleting, setDeleting] = useState<AdminCategory | null>(null)
  const deleteCategory = useDeleteCategory()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Categories power the shop filters and navigation.
        </p>
        <Button
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
          className="uppercase tracking-wider"
        >
          <Plus className="size-4" /> Add Category
        </Button>
      </div>

      <AdminPanel title="Categories">
        {isLoading ? (
          <TableSkeleton rows={5} />
        ) : isError ? (
          <PanelError>Could not load categories — {error instanceof Error ? error.message : 'try again later.'}</PanelError>
        ) : (data?.items.length ?? 0) === 0 ? (
          <PanelEmpty>No categories yet — add the first one.</PanelEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Name</TableHead>
                <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 hidden md:table-cell')}>Slug</TableHead>
                <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5')}>Products</TableHead>
                <TableHead className={cn(tableHeadLabel, 'px-4 sm:px-5 text-right')}>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="px-4 sm:px-5">
                    <p className="font-medium">{c.name}</p>
                    {c.description && (
                      <p className="text-xs text-muted-foreground truncate max-w-[280px]">{c.description}</p>
                    )}
                  </TableCell>
                  <TableCell className="px-4 sm:px-5 hidden md:table-cell font-mono text-xs text-muted-foreground">
                    {c.slug}
                  </TableCell>
                  <TableCell className="px-4 sm:px-5 tabular-nums">{c.productCount}</TableCell>
                  <TableCell className="px-4 sm:px-5 text-right">
                    <div className="inline-flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditing(c)
                          setFormOpen(true)
                        }}
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(c)}
                        aria-label={`Delete ${c.name}`}
                        className="hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </AdminPanel>

      <CategoryFormDialog
        category={editing}
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o)
          if (!o) setEditing(null)
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.productCount > 0
                ? `This category still has ${deleting.productCount} product${deleting.productCount === 1 ? '' : 's'} — move or delete them first.`
                : 'This permanently removes the category. This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault() // keep the dialog open until the request settles
                if (deleting) {
                  deleteCategory.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
                }
              }}
            >
              {deleteCategory.isPending && <Spinner className="size-4" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
