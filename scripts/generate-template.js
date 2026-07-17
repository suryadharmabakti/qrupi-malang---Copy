const ExcelJS = require('exceljs');
const path = require('path');

const headers = [
  'provinsi','jenis_wilayah','nama_wilayah','nama_program','tanggal_mulai_program','tanggal_selesai_program',
  'nama_sekolah','npsn','jenjang','status_sekolah','kecamatan','desa_kelurahan','jumlah_siswa','status_program',
  'tahun_data','bulan_data','jumlah_siswa_dinilai','jumlah_siswa_terbiasa','jumlah_hari_aktif','catatan_bulanan'
];
const widths = [18,16,24,24,22,24,28,15,12,18,20,22,16,18,14,16,22,24,20,38];
const workbook = new ExcelJS.Workbook();
workbook.creator = 'QRUPI';
workbook.created = new Date();

function styleHeader(row) {
  row.height = 30;
  row.eachCell(cell => {
    cell.font = { bold:true, color:{argb:'FFFFFFFF'} };
    cell.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF155E75'} };
    cell.alignment = { vertical:'middle', horizontal:'center', wrapText:true };
    cell.border = { bottom:{style:'thin',color:{argb:'FFFFFFFF'}} };
  });
}
function setupSheet(sheet) {
  sheet.addRow(headers); styleHeader(sheet.getRow(1));
  sheet.views = [{ state:'frozen', ySplit:1 }];
  sheet.autoFilter = { from:'A1', to:'T1' };
  widths.forEach((width,index)=>sheet.getColumn(index+1).width=width);
}

const upload = workbook.addWorksheet('UPLOAD_DATA');
setupSheet(upload);
for(let i=2;i<=301;i++){
  upload.getCell(`I${i}`).dataValidation={type:'list',allowBlank:true,formulae:['"SD,SMP,SMA,SMK"']};
  upload.getCell(`J${i}`).dataValidation={type:'list',allowBlank:true,formulae:['"Negeri,Swasta"']};
  upload.getCell(`N${i}`).dataValidation={type:'list',allowBlank:true,formulae:['"Aktif,Belum Aktif,Selesai"']};
  upload.getCell(`P${i}`).dataValidation={type:'list',allowBlank:false,formulae:['"Januari,Februari,Maret,April,Mei,Juni,Juli,Agustus,September,Oktober,November,Desember"']};
  upload.getCell(`E${i}`).numFmt='dd/mm/yyyy'; upload.getCell(`F${i}`).numFmt='dd/mm/yyyy';
}

const example = workbook.addWorksheet('CONTOH_PENGISIAN');
setupSheet(example);
example.addRow(['Jawa Timur','Kota','Kota Malang','Implementasi QRUPI','01/11/2025','30/06/2026','SDN Contoh 01','20500001','SD','Negeri','Blimbing','Arjosari',320,'Aktif',2025,'November',180,32,8,'Sekolah mulai melakukan input.']);
example.addRow(['Jawa Timur','Kota','Kota Malang','Implementasi QRUPI','01/11/2025','30/06/2026','SDN Contoh 01','20500001','SD','Negeri','Blimbing','Arjosari',320,'Aktif',2025,'Desember',260,65,16,'Penggunaan meningkat.']);
example.addRow(['Jawa Timur','Kota','Kota Malang','Implementasi QRUPI','01/11/2025','30/06/2026','SDN Contoh 02','20500002','SD','Negeri','Klojen','Klojen',280,'Aktif',2026,'Januari',250,70,20,'Pengisian berjalan rutin.']);

const guide = workbook.addWorksheet('PETUNJUK');
guide.columns=[{width:25},{width:100}];
guide.addRows([
  ['PETUNJUK','Isi data hanya pada sheet UPLOAD_DATA. Sheet CONTOH_PENGISIAN tidak perlu diunggah sebagai data.'],
  ['Satu baris','Mewakili satu sekolah untuk satu bulan. Sekolah yang sama boleh ditulis berulang untuk bulan berbeda.'],
  ['Kolom wajib','nama_sekolah, kecamatan, jumlah_siswa, tahun_data, bulan_data, jumlah_siswa_terbiasa.'],
  ['Bulan data','Gunakan nama bulan lengkap: Januari sampai Desember.'],
  ['Jumlah siswa','Total seluruh siswa di sekolah.'],
  ['Siswa dinilai','Jumlah siswa yang dinilai pada bulan tersebut.'],
  ['Siswa terbiasa','Jumlah siswa yang sudah masuk kategori terbiasa. Tidak boleh melebihi jumlah siswa.'],
  ['Perhitungan','Website menghitung persentase = jumlah_siswa_terbiasa ÷ jumlah_siswa × 100.'],
  ['Catatan','Jangan mengubah nama header pada baris pertama. File maksimal 10 MB dan harus berformat .xlsx.']
]);
guide.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};guide.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF102A43'}};
guide.eachRow(row=>row.alignment={vertical:'top',wrapText:true});

const output = path.join(__dirname,'..','public','Template_Input_Massal_QRUPI.xlsx');
workbook.xlsx.writeFile(output).then(()=>console.log(output));
