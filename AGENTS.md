# Workspace Kuralları

## Otomatik Commit ve Push

- Her prompt sonucunda dosyada bir değişiklik yapıldıysa, yanıtı tamamlamadan önce yapılan değişiklikleri mevcut branch'in uzak reposuna (`origin`) commit edip pushla.
- Sadece o prompt kapsamında oluşturulan veya değiştirilen dosyaları stage et (`git add <dosya>`); önceden var olan ve görevle ilgisiz commit edilmemiş değişiklikleri, `.env` veya gizli anahtar/kimlik bilgisi içeren dosyaları kullanıcı açıkça istemedikçe ekleme.
- Dosya değişikliği yapılmayan promptlarda (ör. sadece soru/analiz) boş commit oluşturma.
- Commit mesajlarını yapılan değişikliği net özetleyecek şekilde kısa ve anlaşılır yaz.
- `git push` başarısız olursa (ağ, kimlik doğrulama, çakışma vb.) force-push yapma; hatayı kullanıcıya açıkça bildir.
