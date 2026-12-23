/*
  RUMATIKA — soal tes awal dan tes akhir Mode Kelas
  Disimpan di worker supaya kuncinya tidak ikut terkirim ke murid.
  Setiap soal: [pertanyaan, [4 pilihan], indeks jawaban benar]. Nomor yang sama di tes awal
  dan tes akhir mengukur kemampuan yang sama.
*/
export const SOAL = {
  "titik-temu": {
    awal: [
      ["3 roti dan 2 susu harganya Rp23.000. Jika r harga satu roti dan s harga satu susu dalam rupiah, persamaan yang tepat adalah …", ["r + s = 23.000", "3r + 2s = 23.000", "5rs = 23.000", "2r + 3s = 23.000"], 1],
      ["Titik potong garis x + y = 6 dan x − y = 2 adalah …", ["(2, 4)", "(6, 2)", "(4, 2)", "(3, 3)"], 2],
      ["Diketahui y = x + 3 dan 2x + y = 12. Nilai x adalah …", ["3", "4", "5", "9"], 0],
      ["Dari 2a + b = 11 dan 2a − b = 5, nilai a adalah …", ["3", "6", "8", "4"], 3],
      ["Sistem persamaan x + 2y = 4 dan 2x + 4y = 10 mempunyai …", ["tepat satu penyelesaian", "tak terhingga banyak penyelesaian", "tepat dua penyelesaian", "tidak ada penyelesaian"], 3]
    ],
    akhir: [
      ["4 pensil dan 3 buku harganya Rp25.000. Jika p harga satu pensil dan b harga satu buku dalam rupiah, persamaan yang tepat adalah …", ["7pb = 25.000", "3p + 4b = 25.000", "p + b = 25.000", "4p + 3b = 25.000"], 3],
      ["Titik potong garis x + y = 8 dan x − y = 4 adalah …", ["(6, 2)", "(2, 6)", "(8, 4)", "(4, 4)"], 0],
      ["Diketahui y = x + 2 dan 3x + y = 14. Nilai x adalah …", ["4", "3", "5", "12"], 1],
      ["Dari 3a + b = 14 dan 3a − b = 10, nilai a adalah …", ["2", "8", "4", "12"], 2],
      ["Sistem persamaan x + 3y = 5 dan 2x + 6y = 12 mempunyai …", ["tidak ada penyelesaian", "tepat satu penyelesaian", "tak terhingga banyak penyelesaian", "tepat dua penyelesaian"], 0]
    ]
  },
  "misi-perkemahan": {
    awal: [
      ["Suhu di puncak 4 °C, lalu turun 9 °C. Suhunya menjadi …", ["13 °C", "5 °C", "−5 °C", "−13 °C"], 2],
      ["Hasil dari −7 + 12 − 8 adalah …", ["−3", "3", "13", "−27"], 0],
      ["Hasil dari 5 × (20.000 − 1.000) adalah …", ["99.000", "95.000", "100.000", "105.000"], 1],
      ["Urutan bilangan dari yang memiliki nilai terkecil adalah …", ["−2, −6, 0, 3", "0, −2, 3, −6", "3, 0, −2, −6", "−6, −2, 0, 3"], 3],
      ["Jawaban benar bernilai 4 dan jawaban salah bernilai −2. Skor untuk 10 benar dan 6 salah adalah …", ["52", "28", "40", "34"], 1]
    ],
    akhir: [
      ["Suhu di puncak 6 °C, lalu turun 10 °C. Suhunya menjadi …", ["−4 °C", "4 °C", "16 °C", "−16 °C"], 0],
      ["Hasil dari −9 + 15 − 10 adalah …", ["4", "14", "−34", "−4"], 3],
      ["Hasil dari 6 × (30.000 − 2.000) adalah …", ["178.000", "180.000", "168.000", "192.000"], 2],
      ["Urutan bilangan dari yang memiliki nilai terkecil adalah …", ["−4, −9, 1, 5", "−9, −4, 1, 5", "1, −4, 5, −9", "5, 1, −4, −9"], 1],
      ["Jawaban benar bernilai 5 dan jawaban salah bernilai −2. Skor untuk 8 benar dan 7 salah adalah …", ["54", "40", "26", "33"], 2]
    ]
  },
  "operasi-sigap": {
    awal: [
      ["Kedua sisi siku-siku sebuah segitiga panjangnya 5 cm dan 12 cm. Panjang sisi miringnya …", ["17 cm", "13 cm", "7 cm", "169 cm"], 1],
      ["Sisi miring sebuah segitiga siku-siku 10 cm dan salah satu sisi siku-sikunya 6 cm. Panjang sisi yang lain …", ["8 cm", "4 cm", "16 cm", "√136 cm"], 0],
      ["Tiga bilangan yang merupakan tripel Pythagoras adalah …", ["5, 6, 7", "4, 5, 6", "8, 15, 17", "9, 12, 16"], 2],
      ["Segitiga dengan panjang sisi 5 cm, 6 cm, dan 9 cm adalah segitiga …", ["siku-siku", "lancip", "sama kaki", "tumpul"], 3],
      ["Jarak titik (1, 2) dan (4, 6) pada kertas berpetak adalah …", ["7 satuan", "5 satuan", "25 satuan", "1 satuan"], 1]
    ],
    akhir: [
      ["Kedua sisi siku-siku sebuah segitiga panjangnya 9 cm dan 12 cm. Panjang sisi miringnya …", ["21 cm", "3 cm", "15 cm", "225 cm"], 2],
      ["Sisi miring sebuah segitiga siku-siku 13 cm dan salah satu sisi siku-sikunya 5 cm. Panjang sisi yang lain …", ["8 cm", "18 cm", "√194 cm", "12 cm"], 3],
      ["Tiga bilangan yang merupakan tripel Pythagoras adalah …", ["7, 24, 25", "6, 7, 8", "5, 7, 9", "8, 12, 16"], 0],
      ["Segitiga dengan panjang sisi 6 cm, 7 cm, dan 8 cm adalah segitiga …", ["siku-siku", "lancip", "tumpul", "sama kaki"], 1],
      ["Jarak titik (2, 1) dan (8, 9) pada kertas berpetak adalah …", ["10 satuan", "14 satuan", "100 satuan", "2 satuan"], 0]
    ]
  }
};
