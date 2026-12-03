# BillCheck — ตรวจยอดค้างชำระค่ามือถือ

เว็บแอป (มือถือ + คอมพิวเตอร์) สำหรับตรวจยอดค่ามือถือจากเบอร์โทร
- **ผู้ใช้ทั่วไป**: กรอกเบอร์โทร → ดูยอดค้างชำระรวม, เดือนที่ค้างชำระ, ประวัติบิลที่จ่ายแล้ว
- **แอดมิน**: ล็อกอิน → เพิ่มลูกค้า/บิล, บันทึกการชำระ, ดูภาพรวมยอดค้าง

ข้อมูลเก็บบน **Supabase** (แชร์ทุกเครื่อง) — หน้าผู้ใช้เรียกผ่านฟังก์ชัน `lookup_bills` เท่านั้น
ผู้ใช้ทั่วไปจึงอ่านตารางตรง ๆ ไม่ได้

**เว็บจริง (โหมดสาธิต):** https://billcheck-nu.vercel.app
**ซอร์สโค้ด:** https://github.com/thanakornpick123-boop/billcheck

---

## 0) ลองใช้ทันทีด้วยโหมดสาธิต (ไม่ต้องมี Supabase)

เมื่อรัน `npm run dev` โดยยังไม่มี `.env.local` แอปจะเข้า **โหมดสาธิต** อัตโนมัติ

- ใช้ข้อมูลตัวอย่างเก็บใน `localStorage` ของเบราว์เซอร์นั้น (ไม่แชร์ข้ามเครื่อง)
- บัญชีแอดมินทดลอง: `admin@demo.local` / `demo1234`
- เบอร์ตัวอย่างหน้าผู้ใช้: `081-234-5678`, `089-999-9999`, `086-555-1234`
- กด **รีเซ็ตข้อมูลตัวอย่าง** ได้จากแบนเนอร์ในหน้าแอดมิน
- เมื่อใส่ `.env.local` ตามข้อ 1 แล้ว แอปจะสลับไปใช้ Supabase จริงทันที

> ต้องการใช้โหมดสาธิตบนเวอร์ชัน deploy ด้วย ให้ตั้ง Environment Variable `VITE_DEMO_MODE=true`
> (ถ้าไม่ตั้งและไม่มีค่า Supabase แอปจะแสดงหน้าแจ้งวิธีตั้งค่าแทน)

## 1) ตั้งค่า Supabase (ทำครั้งเดียว)

1. เข้า https://supabase.com → Sign in → **New project**
2. ตั้งชื่อโปรเจกต์, ตั้งรหัสผ่านฐานข้อมูล, เลือก region **Singapore** → Create
3. ไปที่ **SQL Editor** → **New query** → คัดลอกเนื้อหาทั้งหมดของไฟล์
   [`supabase/schema.sql`](supabase/schema.sql) วาง → กด **Run**
4. เพิ่มบัญชีแอดมิน: **Authentication → Users → Add user → Create new user**
   - ใส่อีเมล + รหัสผ่านของแอดมิน
   - เปิด **Auto Confirm User** ด้วย
5. ปิดการสมัครสมาชิกเอง: **Authentication → Providers → Email** →
   ปิด **Enable sign up** (เหลือแค่บัญชีที่เราสร้าง)
6. ไปที่ **Project Settings → API** คัดลอก 2 ค่า:
   - Project URL
   - `anon` `public` key

## 2) ตั้งค่าโปรเจกต์ในเครื่อง

1. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่าจากข้อ 1.6
2. เปิด Terminal ที่โฟลเดอร์ `billcheck` (เครื่องนี้ใช้ Node ใน `C:\Word\.tools\node`)

   ```bash
   export PATH="/c/Word/.tools/node:$PATH"
   npm install
   npm run dev
   ```

3. เปิด http://127.0.0.1:5174
4. เข้าแอดมินที่ http://127.0.0.1:5174/admin/login ด้วยอีเมล/รหัสผ่านจากข้อ 1.4

## 3) วิธีใช้งาน (แอดมิน)

1. **ลูกค้า → เพิ่มลูกค้า** กรอกเบอร์โทร (10 หลัก ขึ้นต้นด้วย 0) และชื่อ
2. เข้าไปที่ลูกค้า → **เพิ่มบิล** เลือกเดือน, จำนวนเงิน, วันครบกำหนด
3. เมื่อลูกค้าจ่ายแล้ว กด **บันทึกชำระแล้ว** (กดยกเลิกได้หากผิดพลาด)
4. หน้า Dashboard สรุปยอดค้างรวมและบิลที่เลยกำหนด

ผู้ใช้ทั่วไปเปิดหน้าแรก กรอกเบอร์โทร แล้วเห็นยอดค้าง + เดือนที่ค้าง + ประวัติการจ่ายทันที

## 4) Deploy บน Vercel

1. Push โค้ดขึ้น GitHub (repo เดิมได้)
2. ที่ Vercel → **Add New → Project** → เลือก repo → ตั้ง **Root Directory = `billcheck`**
3. Framework Preset = **Vite**, Build Command = `npm run build`, Output = `dist`
4. **Environment Variables** เพิ่ม `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` (ค่าเดียวกับ `.env.local`)
5. Deploy แล้วเปิด URL ที่ได้ — ใช้ได้ทั้งมือถือและคอมพิวเตอร์

> หมายเหตุ: ถ้าโปรเจกต์ Vercel เดิมชี้ที่ root ของ repo (GradeCheck)
> ให้สร้าง Vercel project ใหม่แยก หรือเปลี่ยน Root Directory ของโปรเจกต์เดิม

## โครงสร้างข้อมูล

| ตาราง | ฟิลด์หลัก |
| --- | --- |
| `customers` | `phone` (unique), `name` |
| `bills` | `customer_id`, `period` (วันที่ 1 ของเดือน), `amount`, `due_date`, `paid`, `paid_at`, `note` |

สถานะบิลคำนวณจากข้อมูล: `paid = false` และ `due_date` เลยวันนี้ = **ค้างชำระ (เลยกำหนด)**
