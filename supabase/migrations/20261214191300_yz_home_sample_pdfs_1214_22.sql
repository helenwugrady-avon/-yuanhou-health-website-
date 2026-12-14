-- yz_home_sample_pdfs_1214_22
-- Helen 2026-12-14 15:03 ET: add fictional sample PDFs for 我的家's 出院小结 and 体检报告 so they open, and fix their paths.
-- 出院小结 (a5100000-…03) was stored under INS-0005/person/… although 方示范's record belongs to 驿站 INS-0004,
-- so the storage read rule (path house must be the person's house) refused it. Its path is moved to INS-0004/person/<方示范 primary>/.
-- 体检报告 (a5100000-…04) was moved to INS-0004/person/<方示范 primary>/ by the merge (migration 18).
-- The two sample PDF files are uploaded to those paths with the manager test login (anon key), see round2/upload_home_pdfs.mjs.
-- Staff uploads into 我的家: serving-house staff with upload permission can already add files for people they serve
-- (storage policy "serving house upload" + yz_media "serving house add"); PDF is allowed in the bucket since migration 17.
-- No row deleted. TEST project only.
update public.yz_media
   set institution_id = 'INS-0004',
       storage_path = 'INS-0004/person/4a000004-0000-4000-8000-000000000001/demo-discharge-sample.pdf'
 where id = 'a5100000-0000-4000-8000-000000000003'
   and storage_path = 'INS-0005/person/4a000004-0000-4000-8000-000000000001/demo-discharge-sample.pdf';
