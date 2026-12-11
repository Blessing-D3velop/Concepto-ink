-- Concepto Ink: loads everything that is currently on the website into the admin dashboard,
-- so the owner starts with all prices, FAQs, photos and policies already filled in.
-- Includes the owner's updated tattoo sizes (5x5, 10x10, 15x10, 20x15) and lip prices (R1,500 / R1,600 / R1,800).
-- Each block only runs if its table is empty, so it is safe to run again.

insert into ci_service_groups (id, page, title, icon, blurb, from_text, modal_eyebrow, modal_title, modal_accent, modal_intro, layout, sort_order)
select v.* from (values
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$tattoo$q$, $q$Tattoos$q$, $q$fa-pen-nib$q$, $q$Priced by size — from a tiny piece to a full statement work.$q$, null::text, $q$PRICED BY SIZE$q$, $q$Tattoo$q$, $q$Price List$q$, $q$Every tattoo is quoted by size and detail. These are our standard starting prices — final quotes are confirmed at consultation.$q$, $q$rows$q$, 1),
  ('44c792b7-5b78-5462-bbca-a93fa406a058'::uuid, $q$tattoo$q$, $q$Sessions$q$, $q$fa-clock$q$, $q$Book by the hour or a full day for larger custom pieces.$q$, null::text, $q$TIME-BASED BOOKINGS$q$, $q$Session$q$, $q$Pricing$q$, $q$For larger or more complex work, sessions are booked by time rather than by piece.$q$, $q$rows$q$, 2),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$tattoo$q$, $q$Styles$q$, $q$fa-palette$q$, $q$Fine line, realism, script and more — pick a style, get a price.$q$, null::text, $q$PICK YOUR STYLE$q$, $q$Tattoo$q$, $q$Styles$q$, $q$A general guide to pricing by style — actual cost still depends on size and placement.$q$, $q$rows$q$, 3),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$tattoo$q$, $q$Specialty$q$, $q$fa-wand-sparkles$q$, $q$Cover-ups, custom design work, redesigns and touch-ups.$q$, null::text, $q$CUSTOM & CORRECTIVE WORK$q$, $q$Specialty$q$, $q$Services$q$, $q$Cover-ups, custom design, redesign and touch-up work — most start with a short consultation.$q$, $q$rows$q$, 4),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$piercing$q$, $q$Ear Piercings$q$, $q$fa-ear-listen$q$, $q$Lobes, helix, tragus, daith, rook and more.$q$, null::text, $q$CONCEPTO INK PIERCING STUDIO · JOHANNESBURG$q$, $q$Ear$q$, $q$Piercings$q$, $q$A full range of lobe and cartilage placements, priced individually.$q$, $q$chips$q$, 1),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$piercing$q$, $q$Face Piercings$q$, $q$fa-regular$q$, $q$Nostril, septum, eyebrow, lip and labret.$q$, null::text, $q$CONCEPTO INK PIERCING STUDIO · JOHANNESBURG$q$, $q$Face$q$, $q$Piercings$q$, $q$Nostril, septum and lip placements, priced individually.$q$, $q$chips$q$, 2),
  ('d5d75077-f6c7-5531-b30e-660d2404fd30'::uuid, $q$piercing$q$, $q$Body Piercings$q$, $q$fa-user$q$, $q$Navel, nipple and tongue piercings.$q$, null::text, $q$CONCEPTO INK PIERCING STUDIO · JOHANNESBURG$q$, $q$Body$q$, $q$Piercings$q$, $q$Navel, nipple and tongue placements, priced individually.$q$, $q$chips$q$, 3),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$beauty$q$, $q$Brows$q$, $q$fa-eye$q$, $q$Tint, shape and lamination to frame your look.$q$, null::text, $q$BROW BAR$q$, $q$Brow$q$, $q$Menu$q$, $q$From a quick tint to full lamination — shaped and tinted to suit you.$q$, $q$rows$q$, 1),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$beauty$q$, $q$PMU Brows$q$, $q$fa-wand-magic-sparkles$q$, $q$Microblading, ombré powder and combo brows.$q$, null::text, $q$PERMANENT MAKE-UP$q$, $q$PMU$q$, $q$Brows$q$, $q$Semi-permanent brow enhancement — every treatment includes a perfecting session 6–8 weeks later.$q$, $q$rows$q$, 2),
  ('f03a3272-1320-56b3-b6cc-b67328b80a72'::uuid, $q$beauty$q$, $q$Lips$q$, $q$fa-kiss-wink-heart$q$, $q$Lip blush and neutralisation for natural definition.$q$, null::text, $q$LIP ENHANCEMENT$q$, $q$Lip$q$, $q$Treatments$q$, $q$Soft, natural colour and definition — includes a perfecting session 6–8 weeks later.$q$, $q$rows$q$, 3),
  ('77ab6bcf-f5b9-53c2-b4c1-844fe1599ecc'::uuid, $q$beauty$q$, $q$Lashes$q$, $q$fa-eye$q$, $q$Tint and lift for a natural, wide-eyed finish.$q$, null::text, $q$LASH BAR$q$, $q$Lash$q$, $q$Menu$q$, $q$A quick lift and tint for lashes that need no mascara.$q$, $q$rows$q$, 4)
) as v(id, page, title, icon, blurb, from_text, modal_eyebrow, modal_title, modal_accent, modal_intro, layout, sort_order)
where not exists (select 1 from ci_service_groups);

insert into ci_services (group_id, name, description, price_text, unit_text, booking_label, sort_order)
select v.* from (values
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$Tiny Tattoo$q$, $q$Small and subtle pieces up to 5 × 5 cm.$q$, $q$R350–R450$q$, $q$once-off$q$, $q$Tiny Tattoo (up to 5x5cm) — R350–R450$q$, 1),
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$Small Tattoo$q$, $q$Custom pieces up to 10 × 10 cm.$q$, $q$R550–R750$q$, $q$once-off$q$, $q$Small Tattoo — R550–R750$q$, 2),
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$Medium Tattoo$q$, $q$Detailed artwork up to 15 × 10 cm.$q$, $q$R900–R1,300$q$, $q$once-off$q$, $q$Medium Tattoo — R900–R1,300$q$, 3),
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$Large Tattoo$q$, $q$Larger artwork up to 20 × 15 cm.$q$, $q$R1,500–R2,200$q$, $q$once-off$q$, $q$Large Tattoo — R1,500–R2,200$q$, 4),
  ('a901c544-469d-5203-900b-eee9dfcfeebc'::uuid, $q$Extra Large / Detailed Piece$q$, $q$Large-scale, highly detailed work designed around your vision.$q$, $q$From R2,500$q$, $q$quoted$q$, $q$Extra Large / Detailed Piece — From R2,500$q$, 5),
  ('44c792b7-5b78-5462-bbca-a93fa406a058'::uuid, $q$Hourly Session$q$, $q$Flexible tattooing for projects charged by the hour.$q$, $q$R1,000–R1,200$q$, $q$/ hour$q$, $q$Hourly Session — R1,000–R1,200$q$, 1),
  ('44c792b7-5b78-5462-bbca-a93fa406a058'::uuid, $q$3-Hour Session$q$, $q$A dedicated three-hour session for larger pieces.$q$, $q$R2,800–R3,300$q$, $q$once-off$q$, $q$3-Hour Session — R2,800–R3,300$q$, 2),
  ('44c792b7-5b78-5462-bbca-a93fa406a058'::uuid, $q$Half Day$q$, $q$Four hours dedicated to bringing your tattoo concept to life.$q$, $q$R3,500–R4,000$q$, $q$once-off$q$, $q$Half Day — R3,500–R4,000$q$, 3),
  ('44c792b7-5b78-5462-bbca-a93fa406a058'::uuid, $q$Full Day$q$, $q$Seven hours of dedicated tattooing for ambitious projects.$q$, $q$R5,500–R6,500$q$, $q$once-off$q$, $q$Full Day — R5,500–R6,500$q$, 4),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Fine Line$q$, $q$Clean, delicate and precise line work.$q$, $q$R600$q$, $q$once-off$q$, $q$Fine Line — R600$q$, 1),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Minimalist$q$, $q$Simple artwork with a clean aesthetic.$q$, $q$R450$q$, $q$once-off$q$, $q$Minimalist — R450$q$, 2),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Script Lettering$q$, $q$Names, words, quotes and custom lettering.$q$, $q$R500$q$, $q$once-off$q$, $q$Script Lettering — R500$q$, 3),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Black & Grey$q$, $q$Rich shading and monochrome tattoo work.$q$, $q$R700$q$, $q$once-off$q$, $q$Black & Grey — R700$q$, 4),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Ornamental$q$, $q$Decorative, symmetrical and intricate designs.$q$, $q$R800$q$, $q$once-off$q$, $q$Ornamental — R800$q$, 5),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$African / Spiritual / Symbolic$q$, $q$Meaningful custom artwork inspired by identity and symbolism.$q$, $q$From R800$q$, $q$quoted$q$, $q$African / Spiritual / Symbolic — From R800$q$, 6),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Realism$q$, $q$Detailed realistic tattoo artwork.$q$, $q$R1,200$q$, $q$once-off$q$, $q$Realism — R1,200$q$, 7),
  ('21f25f6a-3e3d-575e-af78-783600a4f5a3'::uuid, $q$Portrait$q$, $q$Detailed portrait tattoos with strong attention to detail.$q$, $q$R1,500$q$, $q$once-off$q$, $q$Portrait — R1,500$q$, 8),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Cover-Up$q$, $q$Transform an existing tattoo into new artwork.$q$, $q$Consultation$q$, $q$required$q$, $q$Tattoo Cover-Up — Book Consultation$q$, 1),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Custom Large Work$q$, $q$Large custom pieces quoted individually according to size, detail and complexity.$q$, $q$Custom Quote$q$, $q$quoted$q$, $q$Custom Large Tattoo Work — individual quotation$q$, 2),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Custom Design$q$, $q$Original tattoo artwork designed specifically for you.$q$, $q$R2,000–R2,500$q$, $q$once-off$q$, $q$Custom Design — R2,000–R2,500$q$, 3),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Major Redesign$q$, $q$Major design changes requested after approval.$q$, $q$R150–R300$q$, $q$once-off$q$, $q$Major Redesign — R150–R300$q$, 4),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Old Tattoo Touch-Up$q$, $q$Refresh and restore an existing tattoo.$q$, $q$R500$q$, $q$once-off$q$, $q$Old Tattoo Touch-Up — R500$q$, 5),
  ('4bc0e215-b1f3-52fd-877c-64be4763ca39'::uuid, $q$Tattoo Modification$q$, $q$Modify or alter an existing tattoo where possible.$q$, $q$R700$q$, $q$once-off$q$, $q$Tattoo Modification — R700$q$, 6),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Single Lobe$q$, $q$$q$, $q$R250$q$, $q$$q$, $q$Single Lobe Piercing — R250$q$, 1),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Pair of Lobes$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Pair of Lobes Piercing — R400$q$, 2),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Upper Lobe$q$, $q$$q$, $q$R300$q$, $q$$q$, $q$Upper Lobe Piercing — R300$q$, 3),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Helix$q$, $q$$q$, $q$R350$q$, $q$$q$, $q$Helix Piercing — R350$q$, 4),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Forward Helix$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Forward Helix Piercing — R400$q$, 5),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Flat$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Flat Piercing — R400$q$, 6),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Conch$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Conch Piercing — R400$q$, 7),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Tragus$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Tragus Piercing — R400$q$, 8),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Daith$q$, $q$$q$, $q$R450$q$, $q$$q$, $q$Daith Piercing — R450$q$, 9),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Rook$q$, $q$$q$, $q$R450$q$, $q$$q$, $q$Rook Piercing — R450$q$, 10),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Snug$q$, $q$$q$, $q$R450$q$, $q$$q$, $q$Snug Piercing — R450$q$, 11),
  ('45cd97aa-30ba-5579-a7b2-20179073e7b8'::uuid, $q$Industrial$q$, $q$$q$, $q$R550$q$, $q$$q$, $q$Industrial Piercing — R550$q$, 12),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Nostril$q$, $q$$q$, $q$R400$q$, $q$$q$, $q$Nostril Piercing — R400$q$, 1),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$High Nostril$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$High Nostril Piercing — R500$q$, 2),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Septum$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Septum Piercing — R500$q$, 3),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Eyebrow$q$, $q$$q$, $q$R450$q$, $q$$q$, $q$Eyebrow Piercing — R450$q$, 4),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Lip$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Lip Piercing — R500$q$, 5),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Medusa$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Medusa Piercing — R500$q$, 6),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Labret$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Labret Piercing — R500$q$, 7),
  ('97bb4fa9-1bce-5c3d-b8ec-29d94d878f52'::uuid, $q$Vertical Labret$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Vertical Labret Piercing — R500$q$, 8),
  ('d5d75077-f6c7-5531-b30e-660d2404fd30'::uuid, $q$Navel / Belly$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Navel / Belly Piercing — R500$q$, 1),
  ('d5d75077-f6c7-5531-b30e-660d2404fd30'::uuid, $q$Nipple — Single$q$, $q$$q$, $q$R500$q$, $q$$q$, $q$Nipple — Single Piercing — R500$q$, 2),
  ('d5d75077-f6c7-5531-b30e-660d2404fd30'::uuid, $q$Nipple — Pair$q$, $q$$q$, $q$R900$q$, $q$$q$, $q$Nipple — Pair Piercing — R900$q$, 3),
  ('d5d75077-f6c7-5531-b30e-660d2404fd30'::uuid, $q$Tongue$q$, $q$$q$, $q$R600$q$, $q$$q$, $q$Tongue Piercing — R600$q$, 4),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$Brow Tint$q$, $q$$q$, $q$R150$q$, $q$once-off$q$, $q$Brow Tint — R150$q$, 1),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$Brow Shape$q$, $q$$q$, $q$R180$q$, $q$once-off$q$, $q$Brow Shape — R180$q$, 2),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$Shape + Tint$q$, $q$$q$, $q$R250$q$, $q$once-off$q$, $q$Shape + Tint — R250$q$, 3),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$Brow Lamination + Tint$q$, $q$$q$, $q$R500$q$, $q$once-off$q$, $q$Brow Lamination + Tint — R500$q$, 4),
  ('07dc672f-cefd-5fa8-9b99-e5f9e5575c6e'::uuid, $q$Brow Lamination + Shape + Tint$q$, $q$$q$, $q$R550$q$, $q$once-off$q$, $q$Brow Lamination + Shape + Tint — R550$q$, 5),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$Microblading$q$, $q$$q$, $q$R1,800$q$, $q$once-off$q$, $q$Microblading — R1,800$q$, 1),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$Nano Brows$q$, $q$$q$, $q$R2,200$q$, $q$once-off$q$, $q$Nano Brows — R2,200$q$, 2),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$Ombré Powder Brows$q$, $q$$q$, $q$R2,000$q$, $q$once-off$q$, $q$Ombré Powder Brows — R2,000$q$, 3),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$Combo Brows$q$, $q$$q$, $q$R2,300$q$, $q$once-off$q$, $q$Combo Brows — R2,300$q$, 4),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$Blade & Shade$q$, $q$$q$, $q$R2,200$q$, $q$once-off$q$, $q$Blade & Shade — R2,200$q$, 5),
  ('4d536100-e6a0-51c9-a123-4b7ab004f59b'::uuid, $q$6–8 Week Perfecting Session$q$, $q$Included with every PMU brow treatment above.$q$, $q$Included$q$, $q$$q$, $q$6–8 Week Perfecting Session — Included$q$, 6),
  ('f03a3272-1320-56b3-b6cc-b67328b80a72'::uuid, $q$Lip Blush$q$, $q$$q$, $q$R1,500$q$, $q$once-off$q$, $q$Lip Blush — R1,500$q$, 1),
  ('f03a3272-1320-56b3-b6cc-b67328b80a72'::uuid, $q$Lip Neutralisation$q$, $q$$q$, $q$R1,600$q$, $q$once-off$q$, $q$Lip Neutralisation — R1,600$q$, 2),
  ('f03a3272-1320-56b3-b6cc-b67328b80a72'::uuid, $q$Lip Blush + Liner Effect$q$, $q$$q$, $q$R1,800$q$, $q$once-off$q$, $q$Lip Blush + Liner Effect — R1,800$q$, 3),
  ('f03a3272-1320-56b3-b6cc-b67328b80a72'::uuid, $q$6–8 Week Perfecting Session$q$, $q$Included with every lip treatment above.$q$, $q$Included$q$, $q$$q$, $q$6–8 Week Perfecting Session — Included$q$, 4),
  ('77ab6bcf-f5b9-53c2-b4c1-844fe1599ecc'::uuid, $q$Lash Tint$q$, $q$$q$, $q$R150$q$, $q$once-off$q$, $q$Lash Tint — R150$q$, 1),
  ('77ab6bcf-f5b9-53c2-b4c1-844fe1599ecc'::uuid, $q$Lash Lift$q$, $q$$q$, $q$R450$q$, $q$once-off$q$, $q$Lash Lift — R450$q$, 2),
  ('77ab6bcf-f5b9-53c2-b4c1-844fe1599ecc'::uuid, $q$Lash Lift + Tint$q$, $q$$q$, $q$R550$q$, $q$once-off$q$, $q$Lash Lift + Tint — R550$q$, 3)
) as v(group_id, name, description, price_text, unit_text, booking_label, sort_order)
where not exists (select 1 from ci_services);

insert into ci_faqs (page, question, answer, sort_order)
select v.* from (values
  ($q$home$q$, $q$Where is Concepto Ink located?$q$, $q$<p>Concepto Ink is a private studio at 48 1st Street, Orange Grove (Fairwood), Johannesburg, 2192. <a href="contact.html">See directions and contact details</a>.</p>$q$, 1),
  ($q$home$q$, $q$What are your opening hours?$q$, $q$<p>Monday to Saturday 9:00 AM – 7:00 PM, and Sunday 10:00 AM – 5:30 PM.</p>$q$, 2),
  ($q$home$q$, $q$What services does Concepto Ink offer?$q$, $q$<p>Custom <a href="tattoos.html">tattoos</a>, <a href="piercings.html">ear, face and body piercings</a> and <a href="beauty.html">permanent beauty treatments</a> including microblading, ombré powder brows, lip blush, brow lamination and lash lifts.</p>$q$, 3),
  ($q$home$q$, $q$How do I book an appointment, and what is the booking fee?$q$, $q$<p>Use the <a href="booking.html">booking page</a>. A R200 booking fee is paid securely through PayFast to confirm your slot and is deducted from your final price. You can also WhatsApp us on 083 531 9734.</p>$q$, 4),
  ($q$home$q$, $q$Can I cancel or reschedule my appointment?$q$, $q$<p>Please give at least 48 hours' notice. Late cancellations and no-shows may forfeit the booking deposit. See our <a href="refund-policy.html">refund and exchange policy</a> for how deposits, cancellations and rescheduling are handled.</p>$q$, 5),
  ($q$tattoo$q$, $q$How much does a tattoo cost at Concepto Ink in Johannesburg?$q$, $q$<p>Tattoos are priced by size: tiny (up to 5×5 cm) R350–R450, small R550–R750, medium R900–R1,300, large R1,500–R2,200 and extra-large or detailed pieces from R2,500. Sessions are also available: hourly R1,000–R1,200, 3-hour R2,800–R3,300, half day R3,500–R4,000 and full day R5,500–R6,500. Final quotes are confirmed at consultation.</p>$q$, 1),
  ($q$tattoo$q$, $q$Which tattoo styles do you offer?$q$, $q$<p>Fine line (R600), black &amp; grey (R700), realism (R1,200), portraits (R1,500), script lettering (R500), minimalist (R450), ornamental (R800), African / spiritual / symbolic work (from R800) and fully custom designs (R2,000–R2,500).</p>$q$, 2),
  ($q$tattoo$q$, $q$Do you do cover-ups and touch-ups?$q$, $q$<p>Yes. Cover-ups start with a consultation, old tattoo touch-ups are R500, tattoo modifications are R700 and minor redesigns are R150–R300.</p>$q$, 3),
  ($q$tattoo$q$, $q$How do I book a tattoo, and what is the booking fee?$q$, $q$<p>Use the <a href="booking.html">booking page</a>. A R200 booking fee is paid securely through PayFast to confirm your slot and is deducted from your final price. You can also WhatsApp us on 083 531 9734.</p>$q$, 4),
  ($q$tattoo$q$, $q$How should I look after a new tattoo?$q$, $q$<p>Wash gently with clean hands and mild, fragrance-free soap, then apply a thin layer of aftercare moisturiser once clean and dry. Don't scratch or pick, keep it out of direct sun, avoid swimming, baths and hot tubs while it heals, and wear loose clothing over it.</p>$q$, 5),
  ($q$tattoo$q$, $q$Can I get a refund on a tattoo?$q$, $q$<p>Tattoos are custom artwork, so refunds are generally not available if you change your mind after the work is done. If you have a concern about quality or execution, contact us so it can be assessed. See our <a href="refund-policy.html">refund and exchange policy</a> for how deposits, cancellations and rescheduling are handled.</p>$q$, 6),
  ($q$piercing$q$, $q$How much does a piercing cost at Concepto Ink?$q$, $q$<p>Ear piercings start at R250 (single lobe), with upper lobe R300, helix R350, tragus, conch, flat and forward helix R400, daith, rook and snug R450 and industrial R550. Face piercings: nostril R400, eyebrow R450, and septum, high nostril, lip, labret, vertical labret and medusa R500. Body piercings: navel R500, nipple R500 single or R900 pair, and tongue R600.</p>$q$, 1),
  ($q$piercing$q$, $q$Which piercings can I get?$q$, $q$<p>Ear piercings (lobes, helix, tragus, conch, daith, rook, snug, industrial), face piercings (nostril, septum, eyebrow, lip and labret) and body piercings (navel, nipple and tongue). <a href="gallery.html">See our gallery</a> for examples.</p>$q$, 2),
  ($q$piercing$q$, $q$How do I book a piercing, and what is the booking fee?$q$, $q$<p>Use the <a href="booking.html">booking page</a>. A R200 booking fee is paid securely through PayFast to confirm your slot and is deducted from your final price. You can also WhatsApp us on 083 531 9734.</p>$q$, 3),
  ($q$piercing$q$, $q$Where is the piercing studio and when are you open?$q$, $q$<p>48 1st Street, Orange Grove (Fairwood), Johannesburg, 2192. Open Monday to Saturday 9:00 AM – 7:00 PM and Sunday 10:00 AM – 5:30 PM. <a href="contact.html">Get directions</a>.</p>$q$, 4),
  ($q$piercing$q$, $q$Is the booking fee refundable?$q$, $q$<p>The R200 booking fee secures your appointment and is deducted from your final price. See our <a href="refund-policy.html">refund and exchange policy</a> for how deposits, cancellations and rescheduling are handled.</p>$q$, 5),
  ($q$beauty$q$, $q$How much do microblading, lip blush and lash services cost?$q$, $q$<p>Brows: tint R150, shape R180, shape + tint R250, lamination + tint R500, lamination + shape + tint R550. PMU brows: microblading R1,800, ombré powder brows R2,000, blade &amp; shade R2,200, nano brows R2,200 and combo brows R2,300. Lips: lip blush R1,500, lip neutralisation R1,600 and lip blush + liner effect R1,800. Lashes: tint R150, lift R450 and lift + tint R550.</p>$q$, 1),
  ($q$beauty$q$, $q$What is the difference between microblading, ombré powder brows and combo brows?$q$, $q$<p>Microblading creates fine, hair-like strokes; ombré powder brows give a soft, shaded, powdered look; combo brows blend both techniques. Every appointment begins with a conversation about the look you want.</p>$q$, 2),
  ($q$beauty$q$, $q$Is a follow-up session included with PMU treatments?$q$, $q$<p>Yes — a 6–8 week perfecting session is included with PMU brow treatments.</p>$q$, 3),
  ($q$beauty$q$, $q$How do I book a beauty treatment, and what is the booking fee?$q$, $q$<p>Use the <a href="booking.html">booking page</a>. A R200 booking fee is paid securely through PayFast to confirm your slot and is deducted from your final price. You can also WhatsApp us on 083 531 9734.</p>$q$, 4),
  ($q$beauty$q$, $q$What if I'm not happy with a beauty treatment?$q$, $q$<p>Beauty treatments are personalised, so they can't be exchanged once performed. Contact us as soon as possible so we can assess the matter; a correction or touch-up may be offered depending on the treatment type, healing and professional assessment. See our <a href="refund-policy.html">refund and exchange policy</a> for how deposits, cancellations and rescheduling are handled.</p>$q$, 5)
) as v(page, question, answer, sort_order)
where not exists (select 1 from ci_faqs);

insert into ci_aftercare (icon, title, text, sort_order)
select v.* from (values
  ($q$fa-hand-sparkles$q$, $q$Keep It Clean$q$, $q$Gently wash your tattoo with clean hands and mild, fragrance-free soap. Do not scrub the tattoo or use rough cloths.$q$, 1),
  ($q$fa-droplet$q$, $q$Moisturise$q$, $q$Once clean and dry, apply a thin layer of the recommended tattoo aftercare moisturiser. Avoid applying too much product.$q$, 2),
  ($q$fa-ban$q$, $q$Don't Pick$q$, $q$Peeling, dryness and itching can happen during healing. Do not scratch, pick or pull at flakes or scabs.$q$, 3),
  ($q$fa-sun$q$, $q$Avoid Direct Sun$q$, $q$Keep your healing tattoo away from direct sunlight. Once fully healed, use a suitable sunscreen to help protect the artwork.$q$, 4),
  ($q$fa-water$q$, $q$Avoid Soaking$q$, $q$Avoid swimming, baths, hot tubs and prolonged soaking while your tattoo is healing.$q$, 5),
  ($q$fa-shirt$q$, $q$Wear Loose Clothing$q$, $q$Avoid tight clothing that constantly rubs against your tattoo. Keep the area comfortable and allow it to breathe.$q$, 6)
) as v(icon, title, text, sort_order)
where not exists (select 1 from ci_aftercare);

insert into ci_gallery (url, category, alt, caption, sort_order)
select v.* from (values
  ($q$images/gallery/tattoo-1.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Fine Line Work$q$, $q$Fine Line Work$q$, 1),
  ($q$images/gallery/tattoo-2.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Black & Grey$q$, $q$Black & Grey$q$, 2),
  ($q$images/gallery/tattoo-3.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Script Lettering$q$, $q$Script Lettering$q$, 3),
  ($q$images/gallery/tattoo-4.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Ornamental Design$q$, $q$Ornamental Design$q$, 4),
  ($q$images/gallery/tattoo-5.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Realism Piece$q$, $q$Realism Piece$q$, 5),
  ($q$images/gallery/tattoo-6.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Portrait Work$q$, $q$Portrait Work$q$, 6),
  ($q$images/gallery/tattoo-7.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Cover-Up$q$, $q$Cover-Up$q$, 7),
  ($q$images/gallery/tattoo-13.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Custom Design$q$, $q$Custom Design$q$, 8),
  ($q$images/gallery/tattoo-14.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Symbolic Tattoo$q$, $q$Symbolic Tattoo$q$, 9),
  ($q$images/tattoo.jpeg$q$, $q$tattoo$q$, $q$Concepto Ink tattoo — Minimalist$q$, $q$Minimalist$q$, 10),
  ($q$images/gallery/piercing-1.jpeg$q$, $q$piercing$q$, $q$Concepto Ink piercing — Ear Curation$q$, $q$Ear Curation$q$, 11),
  ($q$images/gallery/piercing-2.jpeg$q$, $q$piercing$q$, $q$Concepto Ink piercing — Helix & Tragus$q$, $q$Helix & Tragus$q$, 12),
  ($q$images/gallery/piercing-3.jpeg$q$, $q$piercing$q$, $q$Concepto Ink piercing — Septum Piercing$q$, $q$Septum Piercing$q$, 13),
  ($q$images/gallery/piercing-4.jpeg$q$, $q$piercing$q$, $q$Concepto Ink piercing — Nostril Piercing$q$, $q$Nostril Piercing$q$, 14),
  ($q$images/gallery/piercing-5.jpeg$q$, $q$piercing$q$, $q$Concepto Ink piercing — Daith Piercing$q$, $q$Daith Piercing$q$, 15),
  ($q$images/gallery/beauty-1.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Microblading$q$, $q$Microblading$q$, 16),
  ($q$images/gallery/beauty-2.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Lip Blush$q$, $q$Lip Blush$q$, 17),
  ($q$images/gallery/beauty-3.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Lash Lift$q$, $q$Lash Lift$q$, 18),
  ($q$images/gallery/beauty-4.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Ombré Brows$q$, $q$Ombré Brows$q$, 19),
  ($q$images/gallery/beauty-5.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Brow Lamination$q$, $q$Brow Lamination$q$, 20),
  ($q$images/gallery/beauty-6.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Combo Brows$q$, $q$Combo Brows$q$, 21),
  ($q$images/gallery/beauty-7.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Nano Brows$q$, $q$Nano Brows$q$, 22),
  ($q$images/gallery/beauty-8.jpeg$q$, $q$beauty$q$, $q$Concepto Ink beauty — Beauty Finish$q$, $q$Beauty Finish$q$, 23)
) as v(url, category, alt, caption, sort_order)
where not exists (select 1 from ci_gallery);

insert into ci_settings (key, value) values
  ($q$phone$q$, $q$083 531 9734$q$),
  ($q$whatsapp$q$, $q$27835319734$q$),
  ($q$address$q$, $q$48 1st Street, Orange Grove,
Fairwood, Johannesburg, 2192$q$),
  ($q$maps_query$q$, $q$Concepto Ink, 48 1st Street, Orange Grove, Fairwood, Johannesburg, 2192$q$),
  ($q$hours$q$, $q$Monday - Saturday: 9:00 AM - 7:00 PM
Sunday: 10:00 AM - 5:30 PM$q$),
  ($q$booking_fee$q$, $q$200$q$),
  ($q$instagram$q$, $q$https://www.instagram.com/concepto_ink/?hl=en$q$),
  ($q$facebook$q$, $q$https://www.facebook.com/p/Concepto-Ink-100054845826745/$q$),
  ($q$tiktok$q$, $q$https://www.tiktok.com/@concepto_ink$q$)
on conflict (key) do nothing;

