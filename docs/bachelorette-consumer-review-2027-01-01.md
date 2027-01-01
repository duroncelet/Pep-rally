# Bachelorette Blueprint: consumer acceptance review

**Scenario tested on the live site, January 1, 2027:** a maid of honor planning for five people, July 16–18 in Austin, $450 per person excluding travel to Austin. Bride likes cozy goth, vegan food, swimming, vintage shops and magic, no clubs. Synthetic details only, signed out; no invitations, bookings, paid transactions or public links created.

## Verdict

The value is not an itinerary template or a list of Google search links. It should be the plan the organizer would otherwise spend hours assembling, getting the group's agreement, and maintaining across text messages. Pep Rally is a marketplace for small, useful outcomes; this is the first flagship. A first-time organizer should see an itinerary worth sending to friends, with a budget and the next decisions, within the first few minutes.

### What was observed on the live consumer journey

- Six-question onboarding worked, Austin autocomplete distinguished Texas, Minnesota and the airport, and free-text preferences were accepted.
- July Austin showed no historical averages. The recommendations were generic searches and the editable itinerary was still template titles, not named activities. The deliverable contained generic placeholders too.
- The $2,250 group allowance contradicted a $0 "group budget estimate" in the money summary. The bride wasn't in the seeded guest list despite the headcount including her. The expense plan started blank, with no clear suggested allocation.
- A synthetic $100 bill split among five correctly yielded four $20 payments to the organizer. No actual payments were sent.
- Native private chat was buried under People and notes; no handoff for an existing group chat app. The read-only HTML preview and PDF made the outcome portable, but the downloaded HTML was not editable.

### Changes in the draft

- Official local picks become editable itinerary entries with provider links; the July Austin scenario now includes Barton Springs Pool, Bouldin Creek Cafe, Charm School Vintage and Esther's Follies, with alternatives explicitly optional. In peak heat the Hill Country drive is not the default. Custom notes can produce several distinct searches, including magic, vintage, and private group entertainment, rather than only the first matching theme. Adult entertainment is only suggested when requested; group consent and age rules must be checked.
- Seasonal context is deterministic, not an invented forecast. NOAA 1991–2020 standard/representative station normals are bundled for 1,133 USW stations; when a selected U.S. city has coordinates and a station within 55 km, show the nearest station's typical high/low and source. This does not cover every rural or international city, and mountains and local microclimates differ. NWS remains the forecast source near departure.
- Seeded guest count includes the named bride. The budget envelope distinguishes $900 lodging, $562.50 meals, $450 activities, $112.50 local transport and $225 contingency from actual expenses and repayments. These are editable targets based on input, not provider prices; opting to cover the bride raises other travelers' shares.
- A visible Group Chat tab offers the existing private Pep Rally room after confirmed guests and saved trip, or a WhatsApp/Discord setup handoff with a copied trip name, kickoff message and a privately stored invite link. Personal WhatsApp/Discord group creation requires the organizer in the provider's app; do not promise automatic creation. Trip HQ has a WhatsApp draft share link. No invites are sent automatically.
- The Trip HQ and PDF include booking handoffs, group budget and seasonal context; private contact information and chat invite links stay out. The new downloadable editable HTML mini-app can be opened, edited and downloaded again offline, or exported as Markdown. It is separate from the saved Rally, not a synchronized multiuser workspace.

### Remaining release gates, in order

1. Deploy only to private staging and run a clean phone-width full flow: new guest plan, actual local picks -> edit -> download PDF and portable mini-app -> edit/re-download the mini-app -> sign in and save -> share Trip HQ -> view signed out -> revoke -> start a private group chat and join with a second account. Ensure the existing Austin plan is not altered. Then verify the same flow on production before spending on ads.
2. Real destination discovery for arbitrary cities, not just a curated city catalog. The current provider searches make the fallback actionable but are not personalized live recommendations, and lodging/restaurant availability and live quotes are not verified. Use a permitted provider with a bounded cost and source-grounded results before claiming broad live discovery or booking.
3. Guest-facing RSVP and poll workflows need true multiuser write permissions, separate per-trip rooms and a way to start a distinct new trip safely. Current public Trip HQ is an updatable organizer-published page, read-only to guests; chat is separate. Do not add automatic group chat claims or pretend guest responses are collected online.
4. Test with five real organizers; measure completed plans, actual link shares and link opens, separately. Ask what they would pay for *after* seeing the usable plan, not before. Charge only once they can reliably get a materially useful outcome.

## Sources for new Austin picks & provider handoffs

- City of Austin Barton Springs Pool: https://www.austintexas.gov/services/visit-barton-springs-pool
- Bouldin Creek Cafe: https://bouldincreekcafe.com/
- Charm School Vintage: https://charmschoolvintage.com/
- Esther's Follies show calendar: https://www.esthersfollies.com/tickets
- Official NOAA monthly normals archive: https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/archive/us-climate-normals_1991-2020_v1.0.1_monthly_multivariate_by-station_c20230404.tar.gz
- WhatsApp group creation: https://faq.whatsapp.com/3242937609289432/
- WhatsApp click to chat: https://faq.whatsapp.com/5913398998672934/
- Discord server creation: https://support.discord.com/hc/en-us/articles/204849977-How-do-I-create-a-server

No payment integration enabled, no actual purchases, no public or staging deployment in this iteration.
