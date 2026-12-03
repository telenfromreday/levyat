const { admin } = require("./db");

const { isActive } = require("./billing");

const { HttpError } = require("./http");



const FREE_SAVE_LIMIT = 1;



async function hasActiveSubscription(org) {

  const s = await admin().from("subscriptions").select("status, current_period_end").eq("org_id", org.id).maybeSingle();

  if (s.error) throw s.error;

  return isActive(s.data);

}



/* When REQUIRE_SUBSCRIPTION=true, server features need an active subscription */

async function requireSubscription(org) {

  if (process.env.REQUIRE_SUBSCRIPTION !== "true") return;

  if (!(await hasActiveSubscription(org))) throw new HttpError(402, "An active subscription is needed for this");

}



/* When REQUIRE_SUBSCRIPTION=true, free accounts may keep one saved statement; paid accounts have no limit */

async function requireSaveAllowance(org) {

  if (process.env.REQUIRE_SUBSCRIPTION !== "true") return;

  if (await hasActiveSubscription(org)) return;

  const c = await admin().from("statements").select("id", { count: "exact", head: true }).eq("org_id", org.id);

  if (c.error) throw c.error;

  if ((c.count || 0) >= FREE_SAVE_LIMIT) throw new HttpError(402, "The free plan includes one saved statement. Upgrade to Livyato Monthly to save more.");

}

module.exports = { requireSubscription, requireSaveAllowance };
