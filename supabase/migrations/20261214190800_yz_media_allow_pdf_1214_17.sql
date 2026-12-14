-- WZ-1214-17 · 两份处方附件打不开（Object not found）
-- 原因：yz_media 里两条「处方（主站导入·测试上传，示例）」指向 yz-test-media，但文件还在旧的 houyuan-test-files 里；
-- 而 yz-test-media 只收照片和视频，PDF 传不进去。这里只让 yz-test-media 也收 PDF（处方、报告），不删任何记录。
-- English: allow PDF in the yz-test-media bucket so the two seeded prescription PDFs can be copied in (copy done with a
-- test staff login through the Storage API, anon key only). No rows are deleted or moved.
update storage.buckets
   set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf')
 where id = 'yz-test-media' and not ('application/pdf' = any(allowed_mime_types));
