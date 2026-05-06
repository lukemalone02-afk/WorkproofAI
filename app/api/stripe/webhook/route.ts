import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase/server'

function getStripe() { return new Stripe(process.env.STRIPE_SECRET_KEY!) }

export async function POST(request: Request) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')!

  const stripe = getStripe()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const serviceClient = await createServiceClient()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const userId = session.metadata?.user_id
    const plan = session.metadata?.plan
    if (userId && plan) {
      await serviceClient
        .from('subscriptions')
        .update({
          plan,
          stripe_subscription_id: session.subscription as string,
          status: 'active',
          trial_ends_at: null,
          posts_used_this_month: 0,
        })
        .eq('user_id', userId)
    }
  }

  if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    const sub = event.data.object as Stripe.Subscription
    const customer = await stripe.customers.retrieve(sub.customer as string) as Stripe.Customer
    const userId = customer.metadata?.supabase_user_id

    if (userId) {
      await serviceClient
        .from('subscriptions')
        .update({
          status: sub.status === 'canceled' ? 'canceled' : sub.status as string,
          current_period_end: new Date((sub as unknown as { current_period_end: number }).current_period_end * 1000).toISOString(),
          ...(sub.status === 'canceled' ? { plan: 'starter' } : {}),
        })
        .eq('user_id', userId)
    }
  }

  if (event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object as Stripe.Invoice
    // Reset monthly usage counter on successful billing cycle
    if (invoice.billing_reason === 'subscription_cycle') {
      const customer = await stripe.customers.retrieve(invoice.customer as string) as Stripe.Customer
      const userId = customer.metadata?.supabase_user_id
      if (userId) {
        await serviceClient
          .from('subscriptions')
          .update({ posts_used_this_month: 0 })
          .eq('user_id', userId)
      }
    }
  }

  return NextResponse.json({ received: true })
}
