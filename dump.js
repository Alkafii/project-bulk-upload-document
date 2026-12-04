review oleh manajer terkait web upload file

# Status initials integration
 - Form pendaftaran API
 - Memo bisnis
 - BRD

# Status SIT
 - Outline SIT
 - Form deployment

# Status UAT
 - BA UAT

# Status verifikasi ASPI
 - surat permohonan integrasi etc.
 - Uji devsite
 - uji fungsi


- nantinya pada table admin dan user, akan menampilkan kolom status yang bersisi 4 status, yakni antara lain Status initials integration, Status SIT, Status UAT, Status verifikasi ASPI.

- pada halaman read_data, admin dan ser dapat melihat grafis yang berisi tahapan apa saja yang telah dilalui serta tahapan apa yang akan dilalui, jadi seperti step gitu.

- hanya role admin yang dapat mengubah status dan memberikan notes kenapa status diubah, perubahan dilakukan pada halaman update_data (role admin), sepertinya dropdown saja, pada role user disable (menurutmu mending hide atau disabe pada admin?)

- status akan berubah tiap kali user upload, missal saat user create data, mengisi nama partner dan API, upload file, status akan initials integration, lalu saat user upload kedua Status SIT, upload ketiga Status UAT, upload keempat Status verifikasi ASPI.

- buat agar saya mudah untuk menambahkan atau update status name, menurutmu apakah perlu ditambahkan fitur crud?


sementara itu ide proses bisnis saya, jika kamu ada ide lain yang lebih baik dan efisien, beritahu saya, intinya manajer saya minta agar status dapat otomatis berubah tiap dokumen diupload, dan hanya admin yang dapat mengubah status.
