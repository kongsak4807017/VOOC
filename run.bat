@echo off
title VOOC Telemed Dev Server Launcher
color 0B
cls
echo ==========================================================
echo    VOOC Telemedicine Task Matching Platform Launcher
echo    Virtual OPD Operation Center - Health Region 1 (MOPH)
echo ==========================================================
echo.
echo [1/3] กำลังตรวจสอบสภาพแวดล้อม Node.js ในระบบ...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] ไม่พบการติดตั้ง Node.js บนเครื่องคอมพิวเตอร์นี้!
    echo กรุณาดาวน์โหลดและติดตั้ง Node.js จาก https://nodejs.org/ ก่อนเปิดใช้งานแพลตฟอร์มนี้
    echo.
    pause
    exit /b
)
echo Node.js เปิดใช้งานปกติ.
echo.
echo [2/3] กำลังตรวจสอบไลบรารีและแพ็กเกจ (node_modules)...
if not exist node_modules (
    echo ไม่พบโฟลเดอร์ node_modules ระบบจะทำการติดตั้งแพ็กเกจให้โดยอัตโนมัติ...
    call npm install
) else (
    echo แพ็กเกจได้รับการติดตั้งเรียบร้อยแล้ว.
)
echo.
echo [3/3] กำลังเปิดใช้งานเซิร์ฟเวอร์พัฒนา VOOC Telemedicine...
echo ระบบจะแสดงผลลิงก์ URL ท้องถิ่น (Local URL) สำหรับเปิดทดสอบบนบราวเซอร์ของท่าน
echo.
call npm run dev
pause
