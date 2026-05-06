import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string
    const orderIndex = parseInt(formData.get('order_index') as string ?? '0')

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const serviceClient = await createServiceClient()
    const fileName = `${user.id}/${jobId}/${type}-${orderIndex}-${Date.now()}.${file.name.split('.').pop()}`
    const bytes = await file.arrayBuffer()

    const { error: uploadError } = await serviceClient.storage
      .from('job_photos')
      .upload(fileName, bytes, { contentType: file.type, upsert: false })

    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 })

    const { data: { publicUrl } } = serviceClient.storage
      .from('job_photos')
      .getPublicUrl(fileName)

    const { data: photo, error: dbError } = await serviceClient
      .from('job_photos')
      .insert({ job_id: jobId, type, storage_url: publicUrl, order_index: orderIndex })
      .select()
      .single()

    if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 })
    return NextResponse.json(photo)
  } catch (err) {
    console.error('Photo upload error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
