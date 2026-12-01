'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, Heart } from 'lucide-react';
import { useSessionStore } from '@/core/infrastructure/state/session-store';
import { socialApi } from '@/features/social/api/social.api';
import { presignedStorage } from '@/core/infrastructure/storage/presigned-upload';
import { extractErrorMessage } from '@/core/infrastructure/http/api-envelope';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Input, FieldLabel } from '@/shared/ui/input';
import { LoadingLedger, ErrorBanner, EmptyState } from '@/shared/ui/data-state';

export default function SocialDashboardPage() {
  const queryClient = useQueryClient();
  const estId = useSessionStore((s) => s.activeEstablecimientoId);
  const [file, setFile] = React.useState<File | null>(null);
  const [descripcion, setDescripcion] = React.useState('');
  const [errMsg, setErrMsg] = React.useState<string | null>(null);

  const { data: feed, isLoading } = useQuery({
    queryKey: ['social', 'feed'],
    queryFn: () => socialApi.feed({ limite: 20 }),
  });

  const publicarMutation = useMutation({
    mutationFn: async () => {
      if (!estId) throw new Error('Selecciona una sucursal');
      if (!file) throw new Error('Selecciona una imagen o video MP4');
      const publicUrl = await presignedStorage.uploadFile(file);
      const isVideo = file.type.startsWith('video/');
      return socialApi.crearPublicacion({
        establecimiento_id: estId,
        tipo_media: isVideo ? 'VIDEO' : 'IMAGEN',
        url_media: publicUrl,
        descripcion: descripcion || undefined,
      });
    },
    onSuccess: () => {
      setFile(null);
      setDescripcion('');
      setErrMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
    onError: (err) => setErrMsg(extractErrorMessage(err)),
  });

  const likeMutation = useMutation({
    mutationFn: (id: string) => socialApi.toggleLike(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D9CFC0] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A67C46]">
          Zero-Upload Directo a MinIO / R2
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#181411]">
          Lookbook &amp; Publicaciones Sociales
        </h1>
      </div>

      {errMsg ? <ErrorBanner error={new Error(errMsg)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Nueva Publicación</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                publicarMutation.mutate();
              }}
            >
              <div>
                <FieldLabel>Archivo (JPG / PNG / MP4)</FieldLabel>
                <Input
                  type="file"
                  accept="image/*,video/mp4"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div>
                <FieldLabel>Descripción del corte</FieldLabel>
                <Input
                  placeholder="Low fade clásico en estudio..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                className="w-full"
                loading={publicarMutation.isPending}
              >
                <Upload className="h-4 w-4" />
                Subir con URL Firmada
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-8">
          {isLoading ? (
            <LoadingLedger label="Cargando lookbook..." />
          ) : !feed || feed.length === 0 ? (
            <EmptyState
              title="Sin publicaciones"
              description="Sube el primer corte o video vertical de tu barbería."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {feed.map((pub) => (
                <Card key={pub.id} className="overflow-hidden">
                  {pub.tipo_media === 'IMAGEN' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pub.url_media}
                      alt={pub.descripcion ?? 'Publicación'}
                      className="h-56 w-full object-cover"
                    />
                  ) : pub.url_media.endsWith('.m3u8') ? (
                    <div className="relative h-56 w-full overflow-hidden bg-[#151210]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/barber-fade.jpg"
                        alt={pub.descripcion ?? 'Reel'}
                        className="h-full w-full object-cover opacity-75"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-[#151210]/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#D3A86A]">
                        Reel HLS
                      </span>
                    </div>
                  ) : (
                    <video
                      src={pub.url_media}
                      controls
                      className="h-56 w-full bg-[#181411] object-cover"
                    />
                  )}
                  <CardContent className="flex items-center justify-between gap-2 pt-3">
                    <p className="line-clamp-2 text-xs text-[#181411]">
                      {pub.descripcion ?? 'Estilo del día'}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => likeMutation.mutate(pub.id)}
                    >
                      <Heart className="h-4 w-4 text-[#A67C46]" />
                      {pub.total_likes ?? 0}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
