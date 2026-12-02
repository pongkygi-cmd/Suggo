/* Sugo – translations (English / Bahasa Indonesia). */
(function (root) {
  'use strict';

  const en = {
    hide_balance: 'Hide balance', show_balance: 'Show balance', collapse: 'Collapse', expand: 'Expand',
    nav_home: 'Home', nav_chart: 'Chart', nav_cashflow: 'Cash flow', nav_settings: 'Settings',
    add: 'Add', transfer: 'Transfer', request: 'Request',
    close: 'Close', save: 'Save', saved: 'Saved', deleted: 'Deleted', delete: 'Delete', edit: 'Edit', back: 'Back', none: 'None',
    confirm_delete: 'This cannot be undone. Delete it?',

    total_balance: 'Total balance', today_expense: 'Today expense', daily_limit: 'Daily spend limit', limit: 'Limit', used: 'used',
    over_limit: 'Over today\'s limit!', no_expense_today: 'No expense yet today', see_all: 'See all',
    saving: 'Saving', wish_list: 'Wish list', to_go: 'to go', ai_analyst: 'AI analyst', health_none: 'Add data to get a health score',
    debts: 'Debts', active: 'active',

    daily_tracker: 'Daily Tracker', date: 'Date', time: 'Time', activity: 'Activity', cash_in: 'Cash in', expense: 'Expense', income: 'Income',
    todays_activity: 'Today\'s Activity', no_activity: 'No activity yet',

    no_date: 'no date', total_owe: 'I owe', total_owed: 'Owed to me', all: 'All', debt_format: 'Format: Name – amount – due date',
    no_debts: 'No debts here. Tap + to add one.', requests: 'Requests (owed to me)', show_paid: 'Show paid', hide_paid: 'Hide paid',
    overdue: 'Overdue', paid_off: 'Paid off', pay: 'Pay', receive: 'Receive', remaining: 'Remaining',
    debt_hutang: 'Hutang', debt_paylater: 'PayLater', debt_kpr: 'KPR', debt_credit: 'Credit', debt_other: 'Other',
    dir_owe: 'I owe', dir_owed: 'Owed to me', type: 'Type', amount_total: 'Total amount', due_date: 'Due date',
    add_debt: 'Add debt', edit_debt: 'Edit debt', err_overpay: 'Amount is more than the remaining balance',

    savings_history: 'Savings', total_saved: 'Total saved', growth_month: 'Growth this month', saving_method: 'Saving method',
    add_saving: 'Add saving', no_savings: 'No savings yet', b_saving: 'Savings', b_emergency: 'Emergency', deposit: 'Deposit', withdraw: 'Withdraw',
    goal: 'Goal', from_account_optional: 'Account (optional)', edit_pot: 'Edit saving method', err_pot_in_use: 'This method still has savings in it',
    err_insufficient: 'Not enough saved in this method',

    my_wish_list: 'My Wish List', add_wish: 'Add wish', add_new_wish: 'Add new wish', edit_wish: 'Edit wish', no_wishes: 'No wishes yet. Add a photo to stay motivated!',
    goal_reached: 'Goal reached!', add_photo: 'Add a photo', choose_photo: 'Choose photo', remove_photo: 'Remove photo', target: 'Target',
    note_where: 'Where to buy (optional)', add_to_wish: 'Add to wish', err_image: 'Could not read that image',

    monthly_analytics: 'Monthly Analytics', tab_plan: 'Plan vs real', tab_expenses: 'Expenses', tab_income: 'Income',
    monthly_income: 'Monthly income', net_saved: 'Net saved', total_spent: 'Total spent', total_income: 'Total income', category_breakdown: 'Category breakdown',
    based_on_salary: 'Based on monthly salary', based_on_income: 'Based on this month\'s income', set_salary: 'Set salary',
    set_salary_hint: 'Set your monthly salary to compare your spending with the 50/20/15/10/5 plan.',
    plan_vs_real: 'Plan vs real', plan: 'Plan', real: 'Real', unallocated: 'Unallocated',
    b_needs: 'Needs', b_charity: 'Charity', b_fun: 'Fun', hint_needs: 'rent, food, bills',
    v_healthy: 'Healthy', v_caution: 'Needs attention', v_unhealthy: 'Unhealthy', v_unknown: 'Not enough data',
    vd_healthy: 'Your money habits match the plan well.', vd_caution: 'Some areas drift from the plan – small changes will fix it.',
    vd_unhealthy: 'Spending and saving are far from the plan. Follow the tips below.', vd_unknown: 'Add your salary and a few transactions to get a verdict.',
    month_in_progress: 'This month is still in progress – savings goals are judged gently until mid-month.',
    how_to_improve: 'How to improve', keep_going: 'Great job – keep going and keep the habit!',
    f_noBase: 'No salary or income recorded for this month yet.',
    s_noBase: 'Set your monthly salary so Sugo can compare you with the 50/20/15/10/5 plan.',
    f_needs: 'Needs (rent, food, bills): {pct}% of your base – plan is {plan}%.',
    s_needs: 'Needs are {overAmt} above plan. Review recurring bills, cook at home more and look for cheaper subscriptions.',
    f_saving: 'Saving: {pct}% of your base – plan is {plan}%.',
    s_saving: 'Move {gapAmt} more into savings. Automate a transfer right after payday.',
    f_emergency: 'Emergency money: {pct}% – plan is {plan}%.',
    s_emergency: 'Set aside {gapAmt} more for emergencies. Aim for 3–6 months of expenses.',
    f_charity: 'Charity: {pct}% – plan is {plan}%.',
    s_charity: 'Give {gapAmt} more to reach your giving goal, or adjust the goal on purpose.',
    f_fun: 'Fun: {pct}% – plan is {plan}%.',
    s_fun: 'Fun spending is {overAmt} over plan. Set a weekly fun budget and use the wish list for big wants.',
    f_flow: 'Spending {actualAmt} vs income {plannedAmt}.',
    s_flow: 'You spent {overAmt} more than you earned. Cut fun and shopping first, then review needs.',
    f_dailyOver: 'You went over the daily limit on {days} day(s) this month.',
    s_dailyOver: 'Plan big purchases ahead so no single day goes over {limitAmt}, or adjust the daily limit.',
    f_debtLoad: 'Debt payments take {pct}% of your base (healthy is under 30%).',
    s_debtLoad: 'Pay the most expensive debt first (PayLater and credit cards) and avoid new installments until you are under 30%.',
    f_overdue: '{n} debt(s) overdue, total {totalAmt}.',
    s_overdue: 'Pay overdue debts first to avoid late fees and interest.',

    settings: 'Settings', language: 'Language', profile: 'Save & load profile',
    profile_hint: 'Export all your data to a file, or load a profile from a file.', save_profile: 'Save profile', load_profile: 'Load profile',
    profile_saved: 'Profile file downloaded', profile_loaded: 'Profile loaded', err_import: 'That file is not a valid Sugo profile',
    import_warn: 'This replaces your current data with the profile ({tx} transactions, {acc} accounts). Continue?',
    reset: 'Reset', reset_hint: 'Delete every account, transaction, saving, wish and debt.', reset_all: 'Reset all data',
    reset_warn: 'All your data on this device will be permanently deleted. Save a profile first if you want a backup.',
    reset_agree: 'I understand and agree to delete all my data', delete_everything: 'Delete everything',
    err_agree: 'Please tick the box to continue', reset_done: 'Everything was reset',
    currency: 'Currency symbol', diagnostics: 'Diagnostics', diag_hint: 'The built-in agent checks the app, repairs broken data and writes a report.',
    run_diagnostics: 'Run diagnostics', bug_tools: 'Bug report & undo', copy_report: 'Copy bug report', undo_fix: 'Undo last fix',
    undo_info: 'Last fix at {time} changed {n} item type(s).', undo_none: 'Nothing to undo.', undone: 'Last fix undone', copied: 'Bug report copied', copy_failed: 'Could not copy',
    budget: 'Budget', monthly_salary: 'Monthly salary', salary_hint: 'Your take-home pay each month. Sugo uses it to calculate the 50/20/15/10/5 plan.',
    load_demo: 'Load demo data', demo_warn: 'This replaces your current data with sample data. You can undo it from Settings.',
    diag_fixed: 'Diagnostics fixed {n} problem(s)', diag_fail: 'Diagnostics found problems – copy the report', diag_ok: 'All checks passed',
    diag_summary: '{pass} passed · {warn} warnings · {fail} failed', diag_fixes: 'Auto-fixes applied',
    dg_storage: 'Storage read/write', dg_data: 'Data integrity', dg_verify: 'Fix verification', dg_plan: 'Plan adds up to 100%', dg_i18n: 'Translations complete',
    dg_dom: 'App skeleton', dg_render: 'All pages render', dg_balance: 'Balances', dg_charts: 'Charts edge cases', dg_analyst: 'AI analyst', dg_parser: 'Amount parser',
    dg_size: 'Storage size', dg_errors: 'Runtime errors',
    fix_state_reset: 'Data was unreadable – reset', fix_settings: 'Settings repaired', fix_accounts: 'Accounts repaired', fix_methods: 'Payment methods repaired',
    fix_tx_removed: 'Invalid transactions removed', fix_tx_field: 'Transaction fields repaired', fix_tx_ref: 'Transactions re-linked to valid accounts/methods',
    fix_dup_id: 'Duplicate IDs fixed', fix_pots: 'Saving methods repaired', fix_savings_removed: 'Invalid savings removed', fix_savings_fixed: 'Savings entries repaired',
    fix_wishes: 'Wish list repaired', fix_debts: 'Debts repaired', fix_debts_removed: 'Invalid debts removed',

    welcome_title: 'Welcome to Sugo', welcome_text: 'Track money, stay healthy. Enter your monthly salary to get the 50/20/15/10/5 plan – or try demo data first.', start_fresh: 'Start fresh',

    name: 'Name', amount: 'Amount', category: 'Category', note: 'Note', method: 'Payment method', method_name: 'Name', add_method: 'Add new', account: 'Account',
    add_tx: 'Add transaction', edit_tx: 'Edit transaction', edit_transfer: 'Edit transfer', from: 'From', to: 'To',
    add_account: 'Add account', edit_account: 'Edit account', balance: 'Balance', acc_bank: 'Bank', acc_ewallet: 'E-wallet', acc_cash: 'Cash',
    err_generic: 'Something went wrong', err_name: 'Please enter a name', err_amount: 'Please enter a valid amount', err_date: 'Please enter a valid date',
    err_two_accounts: 'Add a second account first', err_same_account: 'Choose two different accounts', err_account_in_use: 'This account has activity or is the last one',

    m_cash: 'Cash', m_debit: 'Debit', m_qr: 'QR', m_transfer: 'Bank transfer',
    cat_rent: 'Rent', cat_food: 'Food', cat_bills: 'Bills', cat_transport: 'Transport', cat_health: 'Health', cat_education: 'Education', cat_other: 'Other',
    cat_coffee: 'Coffee & snacks', cat_shopping: 'Shopping', cat_entertainment: 'Entertainment', cat_charity: 'Charity', cat_debt: 'Debt payments',
    inc_salary: 'Salary', inc_freelance: 'Freelance', inc_bonus: 'Bonus', inc_gift: 'Gift', inc_other: 'Other',
  };

  const id = {
    hide_balance: 'Sembunyikan saldo', show_balance: 'Tampilkan saldo', collapse: 'Ciutkan', expand: 'Buka',
    nav_home: 'Beranda', nav_chart: 'Grafik', nav_cashflow: 'Arus kas', nav_settings: 'Pengaturan',
    add: 'Tambah', transfer: 'Transfer', request: 'Tagih',
    close: 'Tutup', save: 'Simpan', saved: 'Tersimpan', deleted: 'Dihapus', delete: 'Hapus', edit: 'Ubah', back: 'Kembali', none: 'Tidak ada',
    confirm_delete: 'Tindakan ini tidak bisa dibatalkan. Hapus?',

    total_balance: 'Total saldo', today_expense: 'Pengeluaran hari ini', daily_limit: 'Batas belanja harian', limit: 'Batas', used: 'terpakai',
    over_limit: 'Melebihi batas hari ini!', no_expense_today: 'Belum ada pengeluaran hari ini', see_all: 'Lihat semua',
    saving: 'Tabungan', wish_list: 'Wish list', to_go: 'lagi', ai_analyst: 'Analis AI', health_none: 'Tambah data untuk skor kesehatan',
    debts: 'Hutang', active: 'aktif',

    daily_tracker: 'Catatan Harian', date: 'Tanggal', time: 'Jam', activity: 'Aktivitas', cash_in: 'Uang masuk', expense: 'Pengeluaran', income: 'Pemasukan',
    todays_activity: 'Aktivitas Hari Ini', no_activity: 'Belum ada aktivitas',

    no_date: 'tanpa tanggal', total_owe: 'Hutang saya', total_owed: 'Piutang saya', all: 'Semua', debt_format: 'Format: Nama – jumlah – jatuh tempo',
    no_debts: 'Belum ada hutang. Ketuk + untuk menambah.', requests: 'Tagihan (orang berhutang ke saya)', show_paid: 'Tampilkan lunas', hide_paid: 'Sembunyikan lunas',
    overdue: 'Terlambat', paid_off: 'Lunas', pay: 'Bayar', receive: 'Terima', remaining: 'Sisa',
    debt_hutang: 'Hutang', debt_paylater: 'PayLater', debt_kpr: 'KPR', debt_credit: 'Kredit', debt_other: 'Lainnya',
    dir_owe: 'Saya berhutang', dir_owed: 'Piutang', type: 'Jenis', amount_total: 'Total jumlah', due_date: 'Jatuh tempo',
    add_debt: 'Tambah hutang', edit_debt: 'Ubah hutang', err_overpay: 'Jumlah melebihi sisa hutang',

    savings_history: 'Tabungan', total_saved: 'Total tabungan', growth_month: 'Pertumbuhan bulan ini', saving_method: 'Metode tabungan',
    add_saving: 'Tambah tabungan', no_savings: 'Belum ada tabungan', b_saving: 'Tabungan', b_emergency: 'Dana darurat', deposit: 'Setor', withdraw: 'Tarik',
    goal: 'Tujuan', from_account_optional: 'Rekening (opsional)', edit_pot: 'Ubah metode tabungan', err_pot_in_use: 'Metode ini masih berisi tabungan',
    err_insufficient: 'Tabungan di metode ini tidak cukup',

    my_wish_list: 'Wish List Saya', add_wish: 'Tambah impian', add_new_wish: 'Tambah impian baru', edit_wish: 'Ubah impian', no_wishes: 'Belum ada impian. Tambah foto agar semangat!',
    goal_reached: 'Target tercapai!', add_photo: 'Tambah foto', choose_photo: 'Pilih foto', remove_photo: 'Hapus foto', target: 'Target',
    note_where: 'Beli di mana (opsional)', add_to_wish: 'Tambah ke impian', err_image: 'Gambar tidak bisa dibaca',

    monthly_analytics: 'Analisis Bulanan', tab_plan: 'Rencana vs nyata', tab_expenses: 'Pengeluaran', tab_income: 'Pemasukan',
    monthly_income: 'Pemasukan bulanan', net_saved: 'Bersih tersimpan', total_spent: 'Total keluar', total_income: 'Total masuk', category_breakdown: 'Rincian kategori',
    based_on_salary: 'Berdasarkan gaji bulanan', based_on_income: 'Berdasarkan pemasukan bulan ini', set_salary: 'Atur gaji',
    set_salary_hint: 'Atur gaji bulanan agar pengeluaranmu bisa dibandingkan dengan rencana 50/20/15/10/5.',
    plan_vs_real: 'Rencana vs nyata', plan: 'Rencana', real: 'Nyata', unallocated: 'Belum teralokasi',
    b_needs: 'Kebutuhan', b_charity: 'Amal', b_fun: 'Hiburan', hint_needs: 'sewa, makan, tagihan',
    v_healthy: 'Sehat', v_caution: 'Perlu perhatian', v_unhealthy: 'Tidak sehat', v_unknown: 'Data belum cukup',
    vd_healthy: 'Kebiasaan keuanganmu sesuai rencana.', vd_caution: 'Beberapa bagian melenceng dari rencana – perubahan kecil bisa memperbaikinya.',
    vd_unhealthy: 'Pengeluaran dan tabungan jauh dari rencana. Ikuti saran di bawah.', vd_unknown: 'Isi gaji dan beberapa transaksi untuk mendapat penilaian.',
    month_in_progress: 'Bulan ini masih berjalan – target tabungan dinilai longgar sampai pertengahan bulan.',
    how_to_improve: 'Cara memperbaiki', keep_going: 'Bagus sekali – pertahankan kebiasaan ini!',
    f_noBase: 'Belum ada gaji atau pemasukan bulan ini.',
    s_noBase: 'Atur gaji bulanan agar Sugo bisa membandingkan dengan rencana 50/20/15/10/5.',
    f_needs: 'Kebutuhan (sewa, makan, tagihan): {pct}% dari dasar – rencana {plan}%.',
    s_needs: 'Kebutuhan melebihi rencana sebesar {overAmt}. Tinjau tagihan rutin, lebih sering masak di rumah, dan cari langganan yang lebih murah.',
    f_saving: 'Tabungan: {pct}% dari dasar – rencana {plan}%.',
    s_saving: 'Pindahkan {gapAmt} lagi ke tabungan. Otomatiskan transfer tepat setelah gajian.',
    f_emergency: 'Dana darurat: {pct}% – rencana {plan}%.',
    s_emergency: 'Sisihkan {gapAmt} lagi untuk dana darurat. Targetkan 3–6 bulan pengeluaran.',
    f_charity: 'Amal: {pct}% – rencana {plan}%.',
    s_charity: 'Beri {gapAmt} lagi untuk mencapai target berbagi, atau sesuaikan target dengan sengaja.',
    f_fun: 'Hiburan: {pct}% – rencana {plan}%.',
    s_fun: 'Hiburan melebihi rencana sebesar {overAmt}. Buat anggaran hiburan mingguan dan pakai wish list untuk keinginan besar.',
    f_flow: 'Pengeluaran {actualAmt} vs pemasukan {plannedAmt}.',
    s_flow: 'Kamu menghabiskan {overAmt} lebih banyak dari pemasukan. Kurangi hiburan dan belanja dulu, lalu tinjau kebutuhan.',
    f_dailyOver: 'Kamu melewati batas harian pada {days} hari bulan ini.',
    s_dailyOver: 'Rencanakan pembelian besar agar tidak ada hari yang melewati {limitAmt}, atau ubah batas harian.',
    f_debtLoad: 'Cicilan hutang memakai {pct}% dari dasar (sehat di bawah 30%).',
    s_debtLoad: 'Lunasi hutang paling mahal dulu (PayLater dan kartu kredit) dan hindari cicilan baru sampai di bawah 30%.',
    f_overdue: '{n} hutang terlambat, total {totalAmt}.',
    s_overdue: 'Bayar hutang yang terlambat lebih dulu agar tidak kena denda dan bunga.',

    settings: 'Pengaturan', language: 'Bahasa', profile: 'Simpan & muat profil',
    profile_hint: 'Ekspor semua data ke file, atau muat profil dari file.', save_profile: 'Simpan profil', load_profile: 'Muat profil',
    profile_saved: 'File profil diunduh', profile_loaded: 'Profil dimuat', err_import: 'File itu bukan profil Sugo yang valid',
    import_warn: 'Ini mengganti data saat ini dengan profil ({tx} transaksi, {acc} rekening). Lanjutkan?',
    reset: 'Reset', reset_hint: 'Hapus semua rekening, transaksi, tabungan, impian, dan hutang.', reset_all: 'Reset semua data',
    reset_warn: 'Semua data di perangkat ini akan dihapus permanen. Simpan profil dulu jika ingin cadangan.',
    reset_agree: 'Saya mengerti dan setuju menghapus semua data saya', delete_everything: 'Hapus semuanya',
    err_agree: 'Centang kotak untuk melanjutkan', reset_done: 'Semua data direset',
    currency: 'Simbol mata uang', diagnostics: 'Diagnostik', diag_hint: 'Agen bawaan memeriksa aplikasi, memperbaiki data rusak, dan membuat laporan.',
    run_diagnostics: 'Jalankan diagnostik', bug_tools: 'Laporan bug & urungkan', copy_report: 'Salin laporan bug', undo_fix: 'Urungkan perbaikan terakhir',
    undo_info: 'Perbaikan terakhir pukul {time} mengubah {n} jenis item.', undo_none: 'Tidak ada yang bisa diurungkan.', undone: 'Perbaikan terakhir diurungkan', copied: 'Laporan bug disalin', copy_failed: 'Gagal menyalin',
    budget: 'Anggaran', monthly_salary: 'Gaji bulanan', salary_hint: 'Gaji bersih tiap bulan. Sugo memakainya untuk menghitung rencana 50/20/15/10/5.',
    load_demo: 'Muat data contoh', demo_warn: 'Ini mengganti data saat ini dengan data contoh. Bisa diurungkan dari Pengaturan.',
    diag_fixed: 'Diagnostik memperbaiki {n} masalah', diag_fail: 'Diagnostik menemukan masalah – salin laporannya', diag_ok: 'Semua pemeriksaan lolos',
    diag_summary: '{pass} lolos · {warn} peringatan · {fail} gagal', diag_fixes: 'Perbaikan otomatis',
    dg_storage: 'Baca/tulis penyimpanan', dg_data: 'Integritas data', dg_verify: 'Verifikasi perbaikan', dg_plan: 'Rencana berjumlah 100%', dg_i18n: 'Terjemahan lengkap',
    dg_dom: 'Kerangka aplikasi', dg_render: 'Semua halaman tampil', dg_balance: 'Saldo', dg_charts: 'Kasus khusus grafik', dg_analyst: 'Analis AI', dg_parser: 'Pembaca nominal',
    dg_size: 'Ukuran penyimpanan', dg_errors: 'Error saat berjalan',
    fix_state_reset: 'Data tidak terbaca – direset', fix_settings: 'Pengaturan diperbaiki', fix_accounts: 'Rekening diperbaiki', fix_methods: 'Metode pembayaran diperbaiki',
    fix_tx_removed: 'Transaksi tidak valid dihapus', fix_tx_field: 'Isian transaksi diperbaiki', fix_tx_ref: 'Transaksi dihubungkan ulang ke rekening/metode valid',
    fix_dup_id: 'ID ganda diperbaiki', fix_pots: 'Metode tabungan diperbaiki', fix_savings_removed: 'Tabungan tidak valid dihapus', fix_savings_fixed: 'Catatan tabungan diperbaiki',
    fix_wishes: 'Wish list diperbaiki', fix_debts: 'Hutang diperbaiki', fix_debts_removed: 'Hutang tidak valid dihapus',

    welcome_title: 'Selamat datang di Sugo', welcome_text: 'Catat uang, tetap sehat. Isi gaji bulananmu untuk rencana 50/20/15/10/5 – atau coba data contoh dulu.', start_fresh: 'Mulai baru',

    name: 'Nama', amount: 'Jumlah', category: 'Kategori', note: 'Catatan', method: 'Metode pembayaran', method_name: 'Nama', add_method: 'Tambah baru', account: 'Rekening',
    add_tx: 'Tambah transaksi', edit_tx: 'Ubah transaksi', edit_transfer: 'Ubah transfer', from: 'Dari', to: 'Ke',
    add_account: 'Tambah rekening', edit_account: 'Ubah rekening', balance: 'Saldo', acc_bank: 'Bank', acc_ewallet: 'E-wallet', acc_cash: 'Tunai',
    err_generic: 'Terjadi kesalahan', err_name: 'Masukkan nama', err_amount: 'Masukkan jumlah yang valid', err_date: 'Masukkan tanggal yang valid',
    err_two_accounts: 'Tambahkan rekening kedua dulu', err_same_account: 'Pilih dua rekening berbeda', err_account_in_use: 'Rekening ini punya aktivitas atau satu-satunya',

    m_cash: 'Tunai', m_debit: 'Debit', m_qr: 'QR', m_transfer: 'Transfer bank',
    cat_rent: 'Sewa', cat_food: 'Makanan', cat_bills: 'Tagihan', cat_transport: 'Transportasi', cat_health: 'Kesehatan', cat_education: 'Pendidikan', cat_other: 'Lainnya',
    cat_coffee: 'Kopi & camilan', cat_shopping: 'Belanja', cat_entertainment: 'Hiburan', cat_charity: 'Amal', cat_debt: 'Cicilan hutang',
    inc_salary: 'Gaji', inc_freelance: 'Freelance', inc_bonus: 'Bonus', inc_gift: 'Hadiah', inc_other: 'Lainnya',
  };

  const DICT = { en, id };
  let lang = 'en';
  const I = {
    dict: DICT,
    getLang: () => lang,
    setLang(l) { lang = DICT[l] ? l : 'en'; if (root.document) root.document.documentElement.lang = lang; },
    t(key, p) {
      let s = DICT[lang][key];
      if (s == null) s = en[key];
      if (s == null) return key;
      return p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? p[k] : m)) : s;
    },
  };

  root.Sugo = root.Sugo || {};
  root.Sugo.i18n = I;
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
