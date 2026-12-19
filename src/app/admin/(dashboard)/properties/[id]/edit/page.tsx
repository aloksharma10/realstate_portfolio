import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ExternalLink } from "lucide-react"

import { AdminHeader, DemoBadge, Panel, PublishBadge } from "@/components/admin/admin-ui"
import { ImageManager } from "@/components/admin/image-manager"
import { PropertyForm } from "@/components/admin/property-form"
import { Button } from "@/components/ui/button"
import { getPropertyForEdit } from "@/lib/data/admin"

export const metadata: Metadata = { title: "Edit property" }

export default async function EditPropertyPage({ params }: PageProps<"/admin/properties/[id]/edit">) {
  const { id } = await params
  const property = await getPropertyForEdit(id)
  if (!property) notFound()

  const { images, id: _id, created_at: _c, updated_at: _u, ...editable } = property
  void [_id, _c, _u]

  return (
    <>
      <AdminHeader
        title={property.title}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <PublishBadge published={property.is_published} />
            <DemoBadge slug={property.slug} />
          </span>
        }
        back={{ href: "/admin/properties", label: "All properties" }}
        actions={
          property.is_published ? (
            <Button asChild variant="outline">
              <a href={`/properties/${property.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden /> View on website
              </a>
            </Button>
          ) : null
        }
      />

      <Panel id="photos" className="mb-6 scroll-mt-6 p-5 sm:p-6">
        <h2 className="mb-5 text-sm font-semibold tracking-wide text-primary uppercase">
          Photos <span className="font-normal text-muted-foreground">({images.length})</span>
        </h2>
        <ImageManager propertyId={property.id} propertyTitle={property.title} initialImages={images} />
      </Panel>

      <PropertyForm mode="edit" id={property.id} property={editable} hasPhotos={images.length > 0} />
    </>
  )
}
