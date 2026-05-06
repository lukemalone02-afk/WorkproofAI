import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const serviceClient = await createServiceClient()

    const { data: job, error } = await serviceClient
      .from('jobs')
      .insert({
        user_id: user.id,
        job_type: body.job_type,
        location: body.location,
        description: body.description,
        status: 'draft',
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Save photos
    if (body.photos?.length) {
      const photoRows = body.photos.map((p: { type: string; storage_url: string; order_index: number }) => ({
        job_id: job.id,
        type: p.type,
        storage_url: p.storage_url,
        order_index: p.order_index,
      }))
      await serviceClient.from('job_photos').insert(photoRows)
    }

    return NextResponse.json(job)
  } catch (err) {
    console.error('Jobs POST error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data, error } = await supabase
      .from('jobs')
      .select(`*, job_photos(*), posts(*)`)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  } catch (err) {
    console.error('Jobs GET error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
