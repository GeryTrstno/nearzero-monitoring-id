function [level, info] = baca_level_api(baseUrl, jendela, user, pass)
%BACA_LEVEL_API  Baca level alarm NearZero dari API situs (Vercel).
%
%   level = baca_level_api("https://nama-proyek.vercel.app")
%   [level, info] = baca_level_api(baseUrl, 5, "Demo", "Testing1")
%
%   Menggantikan pembacaan file log lokal pada versi lama. Server mengembalikan
%   level tertinggi (0-3) dari pelanggaran yang tercatat dalam <jendela> detik
%   terakhir, sama seperti aturan "level tertinggi dalam 5 detik terakhir".
%
%   info berisi: level, window_s, events, latest_at, server_time, dan alarm
%   (keluaran chart Alarm_Logic untuk level itu, dihitung di server dengan
%   port JavaScript yang sama: speaker, strobo_on, buzzer_on, status).
%
%   Token login disimpan di memori fungsi (persistent) dan diperbarui sendiri
%   sebelum habis (berlaku 12 jam) atau bila server menjawab 401.
%
%   Butuh MATLAB R2019b atau lebih baru (blok arguments, webread/webwrite).

arguments
    baseUrl (1,1) string
    jendela (1,1) double {mustBePositive} = 5
    user (1,1) string = "Demo"
    pass (1,1) string = "Testing1"
end

persistent token tokenExp tokenUrl

baseUrl = strip(baseUrl, "right", "/");
jendela = min(300, max(1, round(jendela)));

for percobaan = 1:2
    sekarangMs = posixtime(datetime("now", "TimeZone", "UTC")) * 1000;
    if isempty(token) || tokenUrl ~= baseUrl || sekarangMs > tokenExp - 60e3
        [token, tokenExp] = masuk(baseUrl, user, pass);
        tokenUrl = baseUrl;
    end
    opt = weboptions( ...
        "HeaderFields", {'Authorization', char("Bearer " + token)}, ...
        "ContentType", "json", ...
        "Timeout", 10);
    try
        info = webread(baseUrl + "/api/level", "window", jendela, opt);
        level = double(info.level);
        return
    catch err
        % 401: token kedaluwarsa atau NEARZERO_KEY di server diganti -> login ulang sekali
        if percobaan == 1 && contains(err.message, "401")
            token = [];
            continue
        end
        error("NearZero:api", "Gagal membaca %s/api/level: %s", baseUrl, err.message);
    end
end
end

function [token, exp] = masuk(baseUrl, user, pass)
opt = weboptions("MediaType", "application/json", "ContentType", "json", "Timeout", 10);
try
    r = webwrite(baseUrl + "/api/login", struct("u", char(user), "p", char(pass)), opt);
catch err
    error("NearZero:login", "Login ke %s gagal: %s", baseUrl, err.message);
end
token = string(r.token);
exp = double(r.exp);   % milidetik sejak 1970 (UTC)
end
