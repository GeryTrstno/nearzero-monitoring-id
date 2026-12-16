function pantau_level_live(baseUrl, model, periode, jendela)
%PANTAU_LEVEL_LIVE  Jalankan nearzero_alarm.slx dengan level dari situs NearZero.
%
%   pantau_level_live("https://nama-proyek.vercel.app")
%   pantau_level_live(baseUrl, "nearzero_alarm", 1, 5)
%
%   Setiap <periode> detik, level tertinggi dalam <jendela> detik terakhir dibaca
%   dari /api/level (lihat baca_level_api.m) lalu ditulis ke blok Constant "Level"
%   saat simulasi berjalan. Chart Alarm_Logic, Display, dan Scope bereaksi seperti
%   pada uji manual. Simulasi dibuat berjalan seiring waktu nyata (Simulation Pacing).
%
%   Hentikan dengan Ctrl+C atau tombol Stop di Simulink; simulasi ikut dihentikan.
%   Butuh MATLAB/Simulink R2019b atau lebih baru (model disimpan dengan R2025a).

arguments
    baseUrl (1,1) string
    model (1,1) string = "nearzero_alarm"
    periode (1,1) double {mustBePositive} = 1
    jendela (1,1) double {mustBePositive} = 5
end

load_system(model);
open_system(model);
blk = model + "/Level";
nilaiAwal = get_param(blk, "Value");

set_param(model, "StopTime", "inf");
set_param(model, "EnablePacing", "on", "PacingRate", 1);   % 1 detik simulasi = 1 detik nyata
set_param(blk, "Value", "0");
set_param(model, "SimulationCommand", "start");
beres = onCleanup(@() berhenti(model, blk, nilaiAwal));

fprintf("NearZero: membaca %s/api/level tiap %g s (jendela %g s). Ctrl+C untuk berhenti.\n", ...
    baseUrl, periode, jendela);
levelLama = -1;
while any(strcmp(get_param(model, "SimulationStatus"), ["running", "paused"]))
    try
        [level, info] = baca_level_api(baseUrl, jendela);
        set_param(blk, "Value", num2str(level));
        if level ~= levelLama
            fprintf("[%s] level %d (%d kejadian dalam %d s)\n", ...
                string(datetime("now", "Format", "HH:mm:ss")), level, info.events, info.window_s);
            levelLama = level;
        end
    catch err
        warning("NearZero:baca", "%s", err.message);   % jaringan putus: level terakhir dipertahankan
    end
    pause(periode);
end
end

function berhenti(model, blk, nilaiAwal)
if bdIsLoaded(model)
    if ~strcmp(get_param(model, "SimulationStatus"), "stopped")
        set_param(model, "SimulationCommand", "stop");
    end
    set_param(blk, "Value", nilaiAwal);
    set_param(model, "EnablePacing", "off");
end
fprintf("NearZero: pemantauan dihentikan.\n");
end
