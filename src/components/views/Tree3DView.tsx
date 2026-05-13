'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { Loader2, TreePine } from 'lucide-react'

const SefiroticTree = dynamic(() => import('@/components/SefiroticTree'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0a14]">
      <div className="flex flex-col items-center gap-4">
        <TreePine className="size-12 text-amber-400/80" />
        <div className="flex items-center gap-2 text-amber-200/70">
          <Loader2 className="size-4 animate-spin" />
          <span className="text-sm font-serif">Chargement de l&apos;Arbre séphirotique...</span>
        </div>
      </div>
    </div>
  ),
})

export default function Tree3DView() {
  return (
    <div className="w-full h-full relative" style={{ minHeight: 'calc(100vh - 3.5rem)' }}>
      <Suspense
        fallback={
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0a14]">
            <div className="flex flex-col items-center gap-4">
              <TreePine className="size-12 text-amber-400/80" />
              <div className="flex items-center gap-2 text-amber-200/70">
                <Loader2 className="size-4 animate-spin" />
                <span className="text-sm font-serif">Chargement de l&apos;Arbre séphirotique...</span>
              </div>
            </div>
          </div>
        }
      >
        <SefiroticTree />
      </Suspense>
    </div>
  )
}
