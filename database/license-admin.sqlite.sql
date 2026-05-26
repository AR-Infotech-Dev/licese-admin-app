BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS activation_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      license_number TEXT,
      machine_id TEXT NOT NULL,
      tally_license TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      source_email TEXT,
      source_subject TEXT,
      source_message_id TEXT,
      raw_request TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL, partner_id INTEGER, partner_reference TEXT,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    , partner_id TEXT, firm_name TEXT, address TEXT, city TEXT, state TEXT, gstin TEXT, tally_partner_type TEXT);
CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(agent_id) REFERENCES agents(id)
    );
CREATE TABLE IF NOT EXISTS licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      license_number TEXT NOT NULL,
      machine_id TEXT NOT NULL,
      tally_license TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      license_key TEXT NOT NULL,
      license_json TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
INSERT INTO "activation_requests" ("id","customer_id","customer_name","company","email","phone","license_number","machine_id","tally_license","start_date","end_date","source_email","source_subject","source_message_id","raw_request","status","created_at","partner_id","partner_reference") VALUES (1,1,'Aniket Sonawane','Sai Enterprises','aniketcsonawane@gmail.com','','LCCD2021120007','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a0c08a6.bf5b217f.371970.e307@mx.google.com>','New Activation Request

Customer name: Aniket Sonawane
Company name: Sai Enterprises
Email: aniketcsonawane@gmail.com
Phone number: 9503063266
SATHI licence: LCCD2021120007
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Reference ID: Ravindra Jadhav
Requested at: 2026-05-19T06:50:29.942Z','Completed','2026-05-19T06:51:06.841Z',NULL,NULL),
 (2,2,'Sandeep Thete','Nashik Taluka Shetaki Sahakari Sangh Ltd, Nashik','nashiktalukasanghltd@gmail.com','','LCCD2021120007','DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w','711005670','','','sathiconnects@gmail.com','New Activation Request - Nashik Taluka Shetaki Sahakari Sangh Ltd, Nashik - Tally 711005670','<6a0c2a75.51c11838.27e194.ed5e@mx.google.com>','New Activation Request

Customer name: Sandeep Thete
Company name: Nashik Taluka Shetaki Sahakari Sangh Ltd, Nashik
Email: nashiktalukasanghltd@gmail.com
Phone number: 9921943682
SATHI licence: LCCD2021120007
Tally serial number: 711005670
Machine ID: DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w
Reference ID: -
Requested at: 2026-05-19T09:16:34.963Z','Pending','2026-05-19T10:30:59.408Z',NULL,NULL),
 (3,3,'Right System','Sundaram Pipes','right.tyash@gmail.com','','LCCD2021120007','DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w','711005670','','','sathiconnects@gmail.com','New Activation Request - Sundaram Pipes - Tally 711005670','<6a0c3bc3.efa32d93.3d536a.8d07@mx.google.com>','New Activation Request

Customer name: Right System
Company name: Sundaram Pipes
Email: right.tyash@gmail.com
Phone number: 8888876417
SATHI licence: LCCD2021120007
Tally serial number: 711005670
Machine ID: DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w
Reference ID: -
Requested at: 2026-05-19T10:30:24.667Z','Completed','2026-05-19T10:31:00.424Z',NULL,NULL),
 (4,4,'Sandeep Thete','Nashik Taluka Shetki sahakari sangh','nashiktalukasanghltd@gmail.com','','LCCD2021120007','3MgNBiJ40A2-DiUO_0c1OTORZ_Xrb-DhIFcARr8pjm0','745146513','','','sathiconnects@gmail.com','New Activation Request - Nashik Taluka Shetki sahakari sangh - Tally 745146513','<6a0c5907.30466f7d.22ebe0.d9c2@mx.google.com>','New Activation Request

Customer name: Sandeep Thete
Company name: Nashik Taluka Shetki sahakari sangh
Email: nashiktalukasanghltd@gmail.com
Phone number: 9921943682
SATHI licence: LCCD2021120007
Tally serial number: 745146513
Machine ID: 3MgNBiJ40A2-DiUO_0c1OTORZ_Xrb-DhIFcARr8pjm0
Reference ID: -
Requested at: 2026-05-19T12:35:17.939Z','Completed','2026-05-19T12:35:01.487Z',NULL,NULL),
 (5,5,'Satish Sonje','M/s. Shankar & Son''s , Nashik','shankar.and.sons@gmail.com','','LCCD2021120007','Nn_0aCWe0biJwI3Cs-fNxT7ShOeo5QdebRbFXyc4Q8w','752060853','','','sathiconnects@gmail.com','New Activation Request - M/s. Shankar & Son''s , Nashik - Tally 752060853','<6a0c6f20.45b08227.32c717.c74e@mx.google.com>','New Activation Request

Customer name: Satish Sonje
Company name: M/s. Shankar & Son''s , Nashik
Email: shankar.and.sons@gmail.com
Phone number: 9881903705
SATHI licence: LCCD2021120007
Tally serial number: 752060853
Machine ID: Nn_0aCWe0biJwI3Cs-fNxT7ShOeo5QdebRbFXyc4Q8w
Reference ID: -
Requested at: 2026-05-19T14:09:32.078Z','Completed','2026-05-19T14:08:06.819Z',NULL,NULL),
 (6,6,'Mukesh','Right Tally','right.bmukesh@gmail.com','','LCCD2021120007','DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w','711005670','','','sathiconnects@gmail.com','New Activation Request - Right Tally - Tally 711005670','<6a0d469e.4fd968b2.2929e9.0b76@mx.google.com>','New Activation Request

Customer name: Mukesh
Company name: Right Tally
Email: right.bmukesh@gmail.com
Phone number: 8888876415
SATHI licence: LCCD2021120007
Tally serial number: 711005670
Machine ID: DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w
Reference ID: -
Requested at: 2026-05-20T05:29:00.259Z','Pending','2026-05-20T06:39:11.774Z',NULL,NULL),
 (7,7,'vikram garad','right system','right.gvikram@gmail.com','','LCCD2021120007','DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w','711005670','','','sathiconnects@gmail.com','New Activation Request - right system - Tally 711005670','<6a0d4b13.3e8c6f1d.33b288.5716@mx.google.com>','New Activation Request

Customer name: vikram garad
Company name: right system
Email: right.gvikram@gmail.com
Phone number: 9881134742
SATHI licence: LCCD2021120007
Tally serial number: 711005670
Machine ID: DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w
Reference ID: -
Requested at: 2026-05-20T05:48:00.761Z','Pending','2026-05-20T06:39:12.703Z',NULL,NULL),
 (8,8,'ranjit','Sai Enterprises','ranjitambare7@gmail.com','','LCSD0320220421NSH, LCCD2021120007','FJ5wdNjFOIsQZghjf-uVzQgI4sIWRw-XzO92Ec_-FWA','755791371','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 755791371','<6a0d8a7d.48c6edbb.1b8d7a.e0ca@mx.google.com>','New Activation Request

Customer name: ranjit
Company name: Sai Enterprises
Email: ranjitambare7@gmail.com
Phone number: 9665478057
SATHI licence: LCSD0320220421NSH, LCCD2021120007
Tally serial number: 755791371
Machine ID: FJ5wdNjFOIsQZghjf-uVzQgI4sIWRw-XzO92Ec_-FWA
Reference ID: demo
Requested at: 2026-05-20T10:18:33.621Z','Completed','2026-05-20T10:16:53.474Z',NULL,NULL),
 (9,1,'aniket sonawane','Sai Enterprises','aniketcsonawane@gmail.com','','LCCD2021120007','-','-','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally -','<6a0db479.f6fc7aa5.3c97c.efe9@mx.google.com>','New Activation Request

Customer name: aniket sonawane
Company name: Sai Enterprises
Email: aniketcsonawane@gmail.com
Phone number: 9503063266
SATHI licence: LCCD2021120007
Tally serial number: -
Machine ID: -
Reference ID: -
Requested at: 2026-05-20T13:15:51.562Z','Pending','2026-05-20T13:16:11.031Z',NULL,NULL),
 (10,9,'Shivaji Saraf','Krishi vikas Beej bhandar','kvbbnashik@gmail.com','','LCCD2021120007, LCSD0320220421NSH','qtBufh8OsWasOxprJiDD71_ijPFi2JzkuV4AwVg4vK8','772121664','','','sathiconnects@gmail.com','New Activation Request - Krishi vikas Beej bhandar - Tally 772121664','<6a0eba37.abe97528.36d491.0e08@mx.google.com>','New Activation Request

Customer name: Shivaji Saraf
Company name: Krishi vikas Beej bhandar
Email: kvbbnashik@gmail.com
Phone number: 9096245747
SATHI licence: LCCD2021120007, LCSD0320220421NSH
Tally serial number: 772121664
Machine ID: qtBufh8OsWasOxprJiDD71_ijPFi2JzkuV4AwVg4vK8
Reference ID: -
Requested at: 2026-05-21T07:54:28.635Z','Completed','2026-05-21T07:53:32.996Z',NULL,NULL),
 (11,1,'aniket sonawane','Sai Enterprises','aniketcsonawane@gmail.com','','LCCD2021120007','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a0ef1f6.b47a2ac0.b60f7.6b51@mx.google.com>','New Activation Request

Customer name: aniket sonawane
Company name: Sai Enterprises
Email: aniketcsonawane@gmail.com
Phone number: 9503063266
SATHI licence: LCCD2021120007
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Partner ID: Ravindadada
Requested at: 2026-05-21T11:50:29.648Z','Completed','2026-05-21T11:56:49.302Z',NULL,NULL),
 (12,10,'nfksnfasklfklnn','Sai Enterprises','njnjkjknjnjk@gmail.com','','LCCD2021120007','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a0efd21.6b91a74a.173371.0e47@mx.google.com>','New Activation Request

Customer name: nfksnfasklfklnn
Company name: Sai Enterprises
Email: njnjkjknjnjk@gmail.com
Phone number: 12321331313
SATHI licence: LCCD2021120007
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Partner ID: TP-00003
Requested at: 2026-05-21T12:38:07.317Z','Completed','2026-05-21T12:38:20.733Z',NULL,NULL),
 (13,11,'dasdasdsa','Sai Enterprises','dasda@gmail.com','','LCCD2021120007','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a0efddd.8eba4f7e.d3a02.37cb@mx.google.com>','New Activation Request

Customer name: dasdasdsa
Company name: Sai Enterprises
Email: dasda@gmail.com
Phone number: 2321333131313
SATHI licence: LCCD2021120007
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Partner ID: TP-00001
Requested at: 2026-05-21T12:41:16.859Z','Completed','2026-05-21T12:41:40.760Z',1,'TP-00001'),
 (14,12,'abcd','Sai Enterprises','aniketcsonwane@gmail.com','','FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a0fe385.8c19b2f0.31ff80.de6b@mx.google.com>','New Activation Request

Customer name: abcd
Company name: Sai Enterprises
Email: aniketcsonwane@gmail.com
Phone number: 1231231231
SATHI licence: FSCLN725635728
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Partner ID: TP-00001
Requested at: 2026-05-22T05:01:06.639Z','Completed','2026-05-22T05:01:20.484Z',1,'TP-00001'),
 (15,13,'Tejprakash Modi','MODI AGRIGENETICS (26-27)','modiagrigenetics@gmail.com','','LCSD0320230135NAN, LCSD0320230448NAN','cyhIgoPmStbHMssbUT7XWTggpQqeOxOr8zAQjh4fmCg','755530893','','','sathiconnects@gmail.com','New Activation Request - MODI AGRIGENETICS (26-27) - Tally 755530893','<6a11843b.fbe8b175.38fbeb.a301@mx.google.com>','New Activation Request

Customer name: Tejprakash Modi
Company name: MODI AGRIGENETICS (26-27)
Email: modiagrigenetics@gmail.com
Phone number: 7030800000
SATHI licence: LCSD0320230135NAN, LCSD0320230448NAN
Tally serial number: 755530893
Machine ID: cyhIgoPmStbHMssbUT7XWTggpQqeOxOr8zAQjh4fmCg
Partner ID: abhishekinfotech16@gmail.com
Requested at: 2026-05-23T10:40:56.241Z','Pending','2026-05-23T10:39:26.461Z',NULL,NULL),
 (16,12,'abcd','Sai Enterprises','aniketcsonawane@gmail.com','','FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','','','sathiconnects@gmail.com','New Activation Request - Sai Enterprises - Tally 725635728','<6a118fe4.bfd8d272.94f25.b9a2@mx.google.com>','New Activation Request

Customer name: abcd
Company name: Sai Enterprises
Email: aniketcsonawane@gmail.com
Phone number: 123412341
SATHI licence: FSCLN725635728
Tally serial number: 725635728
Machine ID: OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE
Partner ID: -
Requested at: 2026-05-23T11:28:50.192Z','Pending','2026-05-23T11:28:57.816Z',NULL,NULL);
INSERT INTO "agents" ("id","name","email","phone","notes","created_at","partner_id","firm_name","address","city","state","gstin","tally_partner_type") VALUES (1,'Right System And Software','righttally@gmail.com','1231231231','','2026-05-21T12:40:55.203Z','TP-00001','Right System And Software','Nashik','Sangamner','Maharashtra','','Tally Certified Partner');
INSERT INTO "customers" ("id","agent_id","name","company","email","phone","notes","created_at") VALUES (1,NULL,'Aniket Sonawane','Sai Enterprises','aniketcsonawane@gmail.com','','Created automatically from activation request email.','2026-05-19T06:51:06.837Z'),
 (2,NULL,'Sandeep Thete','Nashik Taluka Shetaki Sahakari Sangh Ltd, Nashik','nashiktalukasanghltd@gmail.com','','Created automatically from activation request email.','2026-05-19T10:30:59.399Z'),
 (3,NULL,'Right System','Sundaram Pipes','right.tyash@gmail.com','','Created automatically from activation request email.','2026-05-19T10:31:00.421Z'),
 (4,NULL,'Sandeep Thete','Nashik Taluka Shetki sahakari sangh','nashiktalukasanghltd@gmail.com','','Created automatically from activation request email.','2026-05-19T12:35:01.478Z'),
 (5,NULL,'Satish Sonje','M/s. Shankar & Son''s , Nashik','shankar.and.sons@gmail.com','','Created automatically from activation request email.','2026-05-19T14:08:06.810Z'),
 (6,NULL,'Mukesh','Right Tally','right.bmukesh@gmail.com','','Created automatically from activation request email.','2026-05-20T06:39:11.763Z'),
 (7,NULL,'vikram garad','right system','right.gvikram@gmail.com','','Created automatically from activation request email.','2026-05-20T06:39:12.700Z'),
 (8,NULL,'ranjit','Sai Enterprises','ranjitambare7@gmail.com','','Created automatically from activation request email.','2026-05-20T10:16:53.456Z'),
 (9,NULL,'Shivaji Saraf','Krishi vikas Beej bhandar','kvbbnashik@gmail.com','','Created automatically from activation request email.','2026-05-21T07:53:32.991Z'),
 (10,NULL,'nfksnfasklfklnn','Sai Enterprises','njnjkjknjnjk@gmail.com','','Created automatically from activation request email.','2026-05-21T12:38:20.728Z'),
 (11,1,'dasdasdsa','Sai Enterprises','dasda@gmail.com','','Created automatically from activation request email.','2026-05-21T12:41:40.758Z'),
 (12,1,'abcd','Sai Enterprises','aniketcsonwane@gmail.com','','Created automatically from activation request email.','2026-05-22T05:01:20.478Z'),
 (13,NULL,'Tejprakash Modi','MODI AGRIGENETICS (26-27)','modiagrigenetics@gmail.com','','Created automatically from activation request email.','2026-05-23T10:39:26.448Z');
INSERT INTO "licenses" ("id","customer_id","license_number","machine_id","tally_license","start_date","end_date","license_key","license_json","status","created_at") VALUES (1,1,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-19','2026-11-19','Jn2Z-Lmu-KTyTWG9.gCe8d98Z5vgV0KnvNMBo4n1IyGxrqFfMU1V0HXndhVO1wo2DBQHHC9vuE6H6iSv_OVfJ39qSGz8-AJpeKfXZ6Q1ciWIEbo9819kgwH5uZFYT8xlnLU-jMkpsWzK2c8usg5g4dlqM5mp-SOa-RgHb_PZ5J7XI2lXGsASGKkFzuzS4Dis9w4To3CkxfOpYipc-mPfLnKhUnVMpO1p7mggRU0G5h44ZIIxi5FWZlaUVQFjOXGtB-1Fgcavh810y45T-0rR6lKo2iTMcF3RgNP6MkvdEWguSnTkDF8c9IkMwsj90nofDvtP8QN_yJNwbyeNkB0grXklNgGfZyN1Vnb89MQ.le5BwOWHK3TjTPmmWj7Bdb6BokPhKrQ4doyXsH85jQ0TUf8d4SMnV6HZ7VQHmgOqZUj_a-aC_0reE-ConRJ3CYmUCENVpfWm0vg94M_HBAqNpVfBHvEKYVmi4y7b9xuZ7VXYC8_SRYTQjr-9sRcIQ0wrTc5mt5ZBD0CvgHpJUDKUvJTBjIqa0zIqVWidDeyONwPfdMP0_gNTyjaU8WQK-cvQBhScOt7NSuI1Gr5WVr5p6tGrXQBhLlgGSxCnRfLMysCdPdUAVMlhgN0dWmX8HZrw8LjOLS9Jt5165o_fb7rrm4Qtyfl7RcsWFAKMY1bDQst0g6NsuZS9TXhnrFAHP-HHViTGyR5AMk_kmE4ezj30J9jki02DmaMKU2TG-NNYNpMG3tTtVgSvpeY3q6T6ayMqpYlQU4gGwe8c37kFIEsPNlEskX-RxC7FltAJqi4hJzIVIYSyVnHb-3PDPVaSE0mZmtvMeVdHKRUZiDttUb7w-cgmtKN8wMDpW4z8y8yOMrl0Yh9k1xZsJqcvZrav8nT7hp_YmQKwbo6EMyXD2xxytYwkLUn5rRQ89lGqR_D67RTdFVVSDAXHAIy7IvzcHxwm4On1yrZoyrKpWQiNW6VYJCD849rWwNBZk_ZFZ2Yz-vXj7Dif01ebqUCJ88m_nbu3SWx-RX0VR0vabj5T0o8','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "Jn2Z-Lmu-KTyTWG9.gCe8d98Z5vgV0KnvNMBo4n1IyGxrqFfMU1V0HXndhVO1wo2DBQHHC9vuE6H6iSv_OVfJ39qSGz8-AJpeKfXZ6Q1ciWIEbo9819kgwH5uZFYT8xlnLU-jMkpsWzK2c8usg5g4dlqM5mp-SOa-RgHb_PZ5J7XI2lXGsASGKkFzuzS4Dis9w4To3CkxfOpYipc-mPfLnKhUnVMpO1p7mggRU0G5h44ZIIxi5FWZlaUVQFjOXGtB-1Fgcavh810y45T-0rR6lKo2iTMcF3RgNP6MkvdEWguSnTkDF8c9IkMwsj90nofDvtP8QN_yJNwbyeNkB0grXklNgGfZyN1Vnb89MQ.le5BwOWHK3TjTPmmWj7Bdb6BokPhKrQ4doyXsH85jQ0TUf8d4SMnV6HZ7VQHmgOqZUj_a-aC_0reE-ConRJ3CYmUCENVpfWm0vg94M_HBAqNpVfBHvEKYVmi4y7b9xuZ7VXYC8_SRYTQjr-9sRcIQ0wrTc5mt5ZBD0CvgHpJUDKUvJTBjIqa0zIqVWidDeyONwPfdMP0_gNTyjaU8WQK-cvQBhScOt7NSuI1Gr5WVr5p6tGrXQBhLlgGSxCnRfLMysCdPdUAVMlhgN0dWmX8HZrw8LjOLS9Jt5165o_fb7rrm4Qtyfl7RcsWFAKMY1bDQst0g6NsuZS9TXhnrFAHP-HHViTGyR5AMk_kmE4ezj30J9jki02DmaMKU2TG-NNYNpMG3tTtVgSvpeY3q6T6ayMqpYlQU4gGwe8c37kFIEsPNlEskX-RxC7FltAJqi4hJzIVIYSyVnHb-3PDPVaSE0mZmtvMeVdHKRUZiDttUb7w-cgmtKN8wMDpW4z8y8yOMrl0Yh9k1xZsJqcvZrav8nT7hp_YmQKwbo6EMyXD2xxytYwkLUn5rRQ89lGqR_D67RTdFVVSDAXHAIy7IvzcHxwm4On1yrZoyrKpWQiNW6VYJCD849rWwNBZk_ZFZ2Yz-vXj7Dif01ebqUCJ88m_nbu3SWx-RX0VR0vabj5T0o8",
  "payloadHash": "lafcMilnOT3t3gjw-EZ5oSXkDJc3Q0RVXBB0Mpow8b4",
  "signature": "le5BwOWHK3TjTPmmWj7Bdb6BokPhKrQ4doyXsH85jQ0TUf8d4SMnV6HZ7VQHmgOqZUj_a-aC_0reE-ConRJ3CYmUCENVpfWm0vg94M_HBAqNpVfBHvEKYVmi4y7b9xuZ7VXYC8_SRYTQjr-9sRcIQ0wrTc5mt5ZBD0CvgHpJUDKUvJTBjIqa0zIqVWidDeyONwPfdMP0_gNTyjaU8WQK-cvQBhScOt7NSuI1Gr5WVr5p6tGrXQBhLlgGSxCnRfLMysCdPdUAVMlhgN0dWmX8HZrw8LjOLS9Jt5165o_fb7rrm4Qtyfl7RcsWFAKMY1bDQst0g6NsuZS9TXhnrFAHP-HHViTGyR5AMk_kmE4ezj30J9jki02DmaMKU2TG-NNYNpMG3tTtVgSvpeY3q6T6ayMqpYlQU4gGwe8c37kFIEsPNlEskX-RxC7FltAJqi4hJzIVIYSyVnHb-3PDPVaSE0mZmtvMeVdHKRUZiDttUb7w-cgmtKN8wMDpW4z8y8yOMrl0Yh9k1xZsJqcvZrav8nT7hp_YmQKwbo6EMyXD2xxytYwkLUn5rRQ89lGqR_D67RTdFVVSDAXHAIy7IvzcHxwm4On1yrZoyrKpWQiNW6VYJCD849rWwNBZk_ZFZ2Yz-vXj7Dif01ebqUCJ88m_nbu3SWx-RX0VR0vabj5T0o8",
  "createdAt": "2026-05-19T06:51:35.884Z"
}','Active','2026-05-19T06:51:35.977Z'),
 (2,3,'FSCLN711005670','DgxDsCQndZVZ12NoysJ6Kn5-4h5UBZRyA20JRZoTd-w','711005670','2026-05-19','2027-05-19','fBuhm4LdyFunLn7-.LbucYyBjrnxzxIAOD2pQp1iE7ToSdNd13JQCxmvy2zVEpiaVYCGUFqiGBDmjpDozh24JRNwenEYXhi-xsA0vQeP49c3sD4nOsSurOUXKNGTiztS6DF8KE999Yg4bx63p4UVyMVN_JkiZTDAOsNzGZqzZ6mhQy8cYcGR3LX-hJ12tERvv3vmjRXbw3izd7-dkAEiUUstyHtH309xARJE6X6e7pQg1YwsjWy7Ol34OMosUv_HXe4pfwm0FV9Ha8ya-8HDG1BPILvrq_XDNqTcGygy5qFBXLykfRKHjEjL2UKid_F1EHOb4EGPgbNKXsc8QCiNlPn1seJV7gKMz0ZXSEQ.cp0I9fnzPouSM0MMHZITcZrwYY-p7yBOs1d7NuD-Ym95zKLAIvsw_GCgZkmrYDFpW3bxZVSYNl7805XfkU8ZjJ5DqSNQY2FQdNMRPopww7H5uZO7aXI0KnnJjU5NIXKa9oftfaYfxm3QdGDdiFokEIVc-BAqaHWjeibja6AgJGXWfIWHdPsS92-ek_sh4WjjlMmiRBkPwUcIXfEfCcDxq7WNLocBxxt6OcTmlR5XMdUC2aCCwHg3v9PvjjSxF8VvqYZFqR-t5GFHXz0-t5fcazDJO_ndVtbEnxT7Yt8Zc5QjGeCRlHkccdoZ1OeQ91JS_w56bcxDlonZVedS9R8q3ZJ3Mh3ou0POV7ajh6E-HZ7Ye8SQi826xn__PdCYBf22-N5nXzfSXFYTdOon-wg7u5ji68vnS2dCkSBHbrU3M-efddV6s75eEXjopVSBFDk7-9L24ZzIrj1UfxBRbtQXzb4kmysbO7Hf3q1CPOgjaCaG3MPSJqIghjEr6JquialJKbwMs02SjGQg6WXn5soD2uhThaTSeUqq_V9cFGfBzPrH5ByDLBDL5bGKijDNdCpQi0O1PWkZZsUOlVLLzWTBsGt7rHiGiJ8g4Hp9uUQEMh2bSajK6xXHaZFw70rwB251MzpdFKz7NVmo3VTrOG4iLh_pBfAh9twDy4uRvLgf2To','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "fBuhm4LdyFunLn7-.LbucYyBjrnxzxIAOD2pQp1iE7ToSdNd13JQCxmvy2zVEpiaVYCGUFqiGBDmjpDozh24JRNwenEYXhi-xsA0vQeP49c3sD4nOsSurOUXKNGTiztS6DF8KE999Yg4bx63p4UVyMVN_JkiZTDAOsNzGZqzZ6mhQy8cYcGR3LX-hJ12tERvv3vmjRXbw3izd7-dkAEiUUstyHtH309xARJE6X6e7pQg1YwsjWy7Ol34OMosUv_HXe4pfwm0FV9Ha8ya-8HDG1BPILvrq_XDNqTcGygy5qFBXLykfRKHjEjL2UKid_F1EHOb4EGPgbNKXsc8QCiNlPn1seJV7gKMz0ZXSEQ.cp0I9fnzPouSM0MMHZITcZrwYY-p7yBOs1d7NuD-Ym95zKLAIvsw_GCgZkmrYDFpW3bxZVSYNl7805XfkU8ZjJ5DqSNQY2FQdNMRPopww7H5uZO7aXI0KnnJjU5NIXKa9oftfaYfxm3QdGDdiFokEIVc-BAqaHWjeibja6AgJGXWfIWHdPsS92-ek_sh4WjjlMmiRBkPwUcIXfEfCcDxq7WNLocBxxt6OcTmlR5XMdUC2aCCwHg3v9PvjjSxF8VvqYZFqR-t5GFHXz0-t5fcazDJO_ndVtbEnxT7Yt8Zc5QjGeCRlHkccdoZ1OeQ91JS_w56bcxDlonZVedS9R8q3ZJ3Mh3ou0POV7ajh6E-HZ7Ye8SQi826xn__PdCYBf22-N5nXzfSXFYTdOon-wg7u5ji68vnS2dCkSBHbrU3M-efddV6s75eEXjopVSBFDk7-9L24ZzIrj1UfxBRbtQXzb4kmysbO7Hf3q1CPOgjaCaG3MPSJqIghjEr6JquialJKbwMs02SjGQg6WXn5soD2uhThaTSeUqq_V9cFGfBzPrH5ByDLBDL5bGKijDNdCpQi0O1PWkZZsUOlVLLzWTBsGt7rHiGiJ8g4Hp9uUQEMh2bSajK6xXHaZFw70rwB251MzpdFKz7NVmo3VTrOG4iLh_pBfAh9twDy4uRvLgf2To",
  "payloadHash": "-sOee-NYQIMS0Gv232U03YsaWGe54uNZt8VeetKFCDE",
  "signature": "cp0I9fnzPouSM0MMHZITcZrwYY-p7yBOs1d7NuD-Ym95zKLAIvsw_GCgZkmrYDFpW3bxZVSYNl7805XfkU8ZjJ5DqSNQY2FQdNMRPopww7H5uZO7aXI0KnnJjU5NIXKa9oftfaYfxm3QdGDdiFokEIVc-BAqaHWjeibja6AgJGXWfIWHdPsS92-ek_sh4WjjlMmiRBkPwUcIXfEfCcDxq7WNLocBxxt6OcTmlR5XMdUC2aCCwHg3v9PvjjSxF8VvqYZFqR-t5GFHXz0-t5fcazDJO_ndVtbEnxT7Yt8Zc5QjGeCRlHkccdoZ1OeQ91JS_w56bcxDlonZVedS9R8q3ZJ3Mh3ou0POV7ajh6E-HZ7Ye8SQi826xn__PdCYBf22-N5nXzfSXFYTdOon-wg7u5ji68vnS2dCkSBHbrU3M-efddV6s75eEXjopVSBFDk7-9L24ZzIrj1UfxBRbtQXzb4kmysbO7Hf3q1CPOgjaCaG3MPSJqIghjEr6JquialJKbwMs02SjGQg6WXn5soD2uhThaTSeUqq_V9cFGfBzPrH5ByDLBDL5bGKijDNdCpQi0O1PWkZZsUOlVLLzWTBsGt7rHiGiJ8g4Hp9uUQEMh2bSajK6xXHaZFw70rwB251MzpdFKz7NVmo3VTrOG4iLh_pBfAh9twDy4uRvLgf2To",
  "createdAt": "2026-05-19T10:31:25.200Z"
}','Active','2026-05-19T10:31:25.291Z'),
 (3,4,'FSCLN745146513','3MgNBiJ40A2-DiUO_0c1OTORZ_Xrb-DhIFcARr8pjm0','745146513','2026-05-19','2027-05-19','3QKCvZPQn3BOq5ia.1BV68dj4qZsIb6-CSLgR5RxRQqsFQ4rf0Vn6SEjsVcn6tIN65MDyoDWNE-wYCizhvwOqH-0-udrrrtR39o1AfkBxNUnKQFloa0ww_VUYpmaPYGG1Q7oW3CduCDzkm_6GP9tw6FkKkq79xKK9ia4Z9-l-cs4Z4o9bPqzO-h87N-JbSuPNDiCLRbcFvrAUZFt8eDQJAyXpG6eNDH6dzfLGylzoa7R0muFnmE67OAwy1XBFcNtw1r9ZQzNfzprDJKAMw5y6atVZRm7p8wk3z46xKq_shmzlxxv1XRjYrE6AmETBGjIzjYY_XyhI_iBglbxsHGEwdA3lChlGoQWox7qbRA.Gt_4XoB5dpLchJGGf3MGsrngSYVKv51bFjqgvcetDiUWfqdaDsX-8FJUzn_tS8Skf4BmnQ9b6HbAnQwR5u4nW1Qk-B314ZFoouHnajnV28QOvOpeSVOl3z3GhNvSnb6jzXSfjJdpDL0Pxk5qO_p8XoacdD9lpwcQ7BadZNfa4kC9UdCqVQIkB6g-aPvGLJOwDW2D9y4wOzUqragJDAFxeEo3pTDHj-dOxCXeceGZtX3VecymbARbuupXZZ1LgyZ1BAVYhkT3azZLwwKvk_9Fk3aUHWFhlzjlk6tjQHbh39FqnV3wvRsdYvJAII6h2JZdhWgWl5S1mgNVTJxBoLoI45kzaiOvZXA2hnn0vsUQxLNI9pX2RjNzZgHp_DPuuc7u6_CdWOUIffxktPmIVTqBHleQ4PzsusK0ll3f6dd34iues8XGO4O3JajgkVmZH8BSYVdoDffmQ3_9Dm-YCcGqVrDCDmyGw7nSUK70U2m9WcafwAU3i1o4Gkq1VR4gzA3S1eGmGtPsXqYko_DvpldYj5YURFg3fvnPOk-HN19ADuQ603FaNs41Q121aIfs_AuPVYH2yPmdKSAEkVYgiHfiTukT7wODcEAk7ewqWae5FUgYs8dd3VXemWTd8O8WO6ToOgVnUmQ6YxE74XbjKajgWwe_vmd0zyf0yUrQzCRqqKk','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "3QKCvZPQn3BOq5ia.1BV68dj4qZsIb6-CSLgR5RxRQqsFQ4rf0Vn6SEjsVcn6tIN65MDyoDWNE-wYCizhvwOqH-0-udrrrtR39o1AfkBxNUnKQFloa0ww_VUYpmaPYGG1Q7oW3CduCDzkm_6GP9tw6FkKkq79xKK9ia4Z9-l-cs4Z4o9bPqzO-h87N-JbSuPNDiCLRbcFvrAUZFt8eDQJAyXpG6eNDH6dzfLGylzoa7R0muFnmE67OAwy1XBFcNtw1r9ZQzNfzprDJKAMw5y6atVZRm7p8wk3z46xKq_shmzlxxv1XRjYrE6AmETBGjIzjYY_XyhI_iBglbxsHGEwdA3lChlGoQWox7qbRA.Gt_4XoB5dpLchJGGf3MGsrngSYVKv51bFjqgvcetDiUWfqdaDsX-8FJUzn_tS8Skf4BmnQ9b6HbAnQwR5u4nW1Qk-B314ZFoouHnajnV28QOvOpeSVOl3z3GhNvSnb6jzXSfjJdpDL0Pxk5qO_p8XoacdD9lpwcQ7BadZNfa4kC9UdCqVQIkB6g-aPvGLJOwDW2D9y4wOzUqragJDAFxeEo3pTDHj-dOxCXeceGZtX3VecymbARbuupXZZ1LgyZ1BAVYhkT3azZLwwKvk_9Fk3aUHWFhlzjlk6tjQHbh39FqnV3wvRsdYvJAII6h2JZdhWgWl5S1mgNVTJxBoLoI45kzaiOvZXA2hnn0vsUQxLNI9pX2RjNzZgHp_DPuuc7u6_CdWOUIffxktPmIVTqBHleQ4PzsusK0ll3f6dd34iues8XGO4O3JajgkVmZH8BSYVdoDffmQ3_9Dm-YCcGqVrDCDmyGw7nSUK70U2m9WcafwAU3i1o4Gkq1VR4gzA3S1eGmGtPsXqYko_DvpldYj5YURFg3fvnPOk-HN19ADuQ603FaNs41Q121aIfs_AuPVYH2yPmdKSAEkVYgiHfiTukT7wODcEAk7ewqWae5FUgYs8dd3VXemWTd8O8WO6ToOgVnUmQ6YxE74XbjKajgWwe_vmd0zyf0yUrQzCRqqKk",
  "payloadHash": "2iSCPbeEA1-BWNpXg_CphW9h1dBfxsDrqetPvYcNxDY",
  "signature": "Gt_4XoB5dpLchJGGf3MGsrngSYVKv51bFjqgvcetDiUWfqdaDsX-8FJUzn_tS8Skf4BmnQ9b6HbAnQwR5u4nW1Qk-B314ZFoouHnajnV28QOvOpeSVOl3z3GhNvSnb6jzXSfjJdpDL0Pxk5qO_p8XoacdD9lpwcQ7BadZNfa4kC9UdCqVQIkB6g-aPvGLJOwDW2D9y4wOzUqragJDAFxeEo3pTDHj-dOxCXeceGZtX3VecymbARbuupXZZ1LgyZ1BAVYhkT3azZLwwKvk_9Fk3aUHWFhlzjlk6tjQHbh39FqnV3wvRsdYvJAII6h2JZdhWgWl5S1mgNVTJxBoLoI45kzaiOvZXA2hnn0vsUQxLNI9pX2RjNzZgHp_DPuuc7u6_CdWOUIffxktPmIVTqBHleQ4PzsusK0ll3f6dd34iues8XGO4O3JajgkVmZH8BSYVdoDffmQ3_9Dm-YCcGqVrDCDmyGw7nSUK70U2m9WcafwAU3i1o4Gkq1VR4gzA3S1eGmGtPsXqYko_DvpldYj5YURFg3fvnPOk-HN19ADuQ603FaNs41Q121aIfs_AuPVYH2yPmdKSAEkVYgiHfiTukT7wODcEAk7ewqWae5FUgYs8dd3VXemWTd8O8WO6ToOgVnUmQ6YxE74XbjKajgWwe_vmd0zyf0yUrQzCRqqKk",
  "createdAt": "2026-05-19T12:35:50.708Z"
}','Active','2026-05-19T12:35:50.787Z'),
 (4,5,'FSCLN752060853','Nn_0aCWe0biJwI3Cs-fNxT7ShOeo5QdebRbFXyc4Q8w','752060853','2026-05-19','2027-05-19','TZU9k3k_vShkB9uP.59x9saCcrS_Z8rR3CfCNPHemDMxWl2xxE3igVph1BbrF5vG2lNs1bnF7XfYAHG70twTURBPy_RweApkOAeI1BFNfW4aJYhLCKKqGWMfsq9JP1a8QQGsPq7nK9iVfpeuzSRHfxCsMFTjpz9xg5DYIQOpAHNgM59sGg-LP3f8yA_TAnWcGz8u-x584HapJqauWeuiWs_1PtftcgldZQuWP0YqAK89XgRPOOm6KFvcBj6aeCMpFdMqa5Yin6hcR_OlhrghsE-J7CrGXdsqM3Jk2qCuQ9WyPy5RKXbKvUJbbUSSRACI08ShmXAdj0vcoCYKW-cotlDPNThtE-lVIY2LwjA.G83zwK_NA8A35KqkqXfCgL7UMLN6H0XplZxwMZgW0Yb0WCD8WcauUNRs68YmT_BdhWR8CC4yEliIGGNbxLlAo2UHCvVVwvE-XchXtmDJ5eG1GiPhbyuA2EV_cI8UzBlnwmTnSPOr5qmOQmVYnFaRxsYXIKOtYApj0_7H0HAsG8TFnQczVFMV5OqimpTO-9ovVxmEnweu9_9dBBUXlo9Na92pjnZOUpw5obQCm-wEHbNWfAQXjxiNQeTEglNIIo4g2ZD7Nuvx4cKpRx08SHrKzv3iOv1GGAwa4XSSzzOfWYCYhF--xTFMjt7l6B-LLDNQoL_BadUc-smSOJEwlC4IzekbGkhPcgLakwpx_Xg4Z-mIc8qr0cmfTm4odb3HtrXy6kxlpHDCK2AiO5BgHkqSAwTepTFQwsKS2yxlwSXTsomNIYaVeNWgLmkB0U6FH5UIGnMjjx_b52hlUVg6VLrGtdJTjQERhO4fvjcHFebFH_AjSPoHbic-BHeZ9zO1BJYLrMPfAFqny6QTAdZOCRS_Na2wlwa_Rma9dHIJ81hWsuM1TQFl-mRbU79dTgL-pdA-z2mfpv9JdknamCNYMoFSfG3gi2RzI9dUoVyDJZuPGboIa72wCmFWF9ZDicaeD8szRF-LjhvqL44hCOHgGkduHuFD0JDFDr2LkaAG3WQn8cM','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "TZU9k3k_vShkB9uP.59x9saCcrS_Z8rR3CfCNPHemDMxWl2xxE3igVph1BbrF5vG2lNs1bnF7XfYAHG70twTURBPy_RweApkOAeI1BFNfW4aJYhLCKKqGWMfsq9JP1a8QQGsPq7nK9iVfpeuzSRHfxCsMFTjpz9xg5DYIQOpAHNgM59sGg-LP3f8yA_TAnWcGz8u-x584HapJqauWeuiWs_1PtftcgldZQuWP0YqAK89XgRPOOm6KFvcBj6aeCMpFdMqa5Yin6hcR_OlhrghsE-J7CrGXdsqM3Jk2qCuQ9WyPy5RKXbKvUJbbUSSRACI08ShmXAdj0vcoCYKW-cotlDPNThtE-lVIY2LwjA.G83zwK_NA8A35KqkqXfCgL7UMLN6H0XplZxwMZgW0Yb0WCD8WcauUNRs68YmT_BdhWR8CC4yEliIGGNbxLlAo2UHCvVVwvE-XchXtmDJ5eG1GiPhbyuA2EV_cI8UzBlnwmTnSPOr5qmOQmVYnFaRxsYXIKOtYApj0_7H0HAsG8TFnQczVFMV5OqimpTO-9ovVxmEnweu9_9dBBUXlo9Na92pjnZOUpw5obQCm-wEHbNWfAQXjxiNQeTEglNIIo4g2ZD7Nuvx4cKpRx08SHrKzv3iOv1GGAwa4XSSzzOfWYCYhF--xTFMjt7l6B-LLDNQoL_BadUc-smSOJEwlC4IzekbGkhPcgLakwpx_Xg4Z-mIc8qr0cmfTm4odb3HtrXy6kxlpHDCK2AiO5BgHkqSAwTepTFQwsKS2yxlwSXTsomNIYaVeNWgLmkB0U6FH5UIGnMjjx_b52hlUVg6VLrGtdJTjQERhO4fvjcHFebFH_AjSPoHbic-BHeZ9zO1BJYLrMPfAFqny6QTAdZOCRS_Na2wlwa_Rma9dHIJ81hWsuM1TQFl-mRbU79dTgL-pdA-z2mfpv9JdknamCNYMoFSfG3gi2RzI9dUoVyDJZuPGboIa72wCmFWF9ZDicaeD8szRF-LjhvqL44hCOHgGkduHuFD0JDFDr2LkaAG3WQn8cM",
  "payloadHash": "llh8LeOPdpTWyc5H0benhZ2bjPEYXVb78nUtMetyyG8",
  "signature": "G83zwK_NA8A35KqkqXfCgL7UMLN6H0XplZxwMZgW0Yb0WCD8WcauUNRs68YmT_BdhWR8CC4yEliIGGNbxLlAo2UHCvVVwvE-XchXtmDJ5eG1GiPhbyuA2EV_cI8UzBlnwmTnSPOr5qmOQmVYnFaRxsYXIKOtYApj0_7H0HAsG8TFnQczVFMV5OqimpTO-9ovVxmEnweu9_9dBBUXlo9Na92pjnZOUpw5obQCm-wEHbNWfAQXjxiNQeTEglNIIo4g2ZD7Nuvx4cKpRx08SHrKzv3iOv1GGAwa4XSSzzOfWYCYhF--xTFMjt7l6B-LLDNQoL_BadUc-smSOJEwlC4IzekbGkhPcgLakwpx_Xg4Z-mIc8qr0cmfTm4odb3HtrXy6kxlpHDCK2AiO5BgHkqSAwTepTFQwsKS2yxlwSXTsomNIYaVeNWgLmkB0U6FH5UIGnMjjx_b52hlUVg6VLrGtdJTjQERhO4fvjcHFebFH_AjSPoHbic-BHeZ9zO1BJYLrMPfAFqny6QTAdZOCRS_Na2wlwa_Rma9dHIJ81hWsuM1TQFl-mRbU79dTgL-pdA-z2mfpv9JdknamCNYMoFSfG3gi2RzI9dUoVyDJZuPGboIa72wCmFWF9ZDicaeD8szRF-LjhvqL44hCOHgGkduHuFD0JDFDr2LkaAG3WQn8cM",
  "createdAt": "2026-05-19T14:08:30.335Z"
}','Active','2026-05-19T14:08:30.404Z'),
 (5,8,'FSCLN755791371','FJ5wdNjFOIsQZghjf-uVzQgI4sIWRw-XzO92Ec_-FWA','755791371','2026-05-20','2027-05-20','hGsfiMFgKgXpwvUo.DmqCbboYT_HoF9H955UXUeEaFAEoCy35msU5AgxEAT25kjDLTc6bF6WCv4J4X1sR-T1Q8pS7ZEmxU5U6bNAgwaLIV4nTP-_QXTptYVnkZ3f2349qd7uuJMhYHx_EH1ckecwCFeBiSCms3Rw--XAVfSOw5gmGrEpEitgNUn4G3un8D_pahuHWqg13_dY0izZi2AKdYvEbB12kyr_qehqrehq4ahi1tX-4m8WOVDh-AFFldFnfwFmbYeYTj3KRQgnqw1I1Dab6tPTFctHpIfFflNW9f0tvqh1eE7CqOFve3AQzz86b_SnxpHit2R3BF_e-wglYC4Uz-UbIl0e0zwVLNw.TULi6hnhU-8cZ0Vfg15MHN0ogGlzLGFNV0FV13F5EAlB5yPpDegCd8FSNJ2jFkeMTo2C6Xr_fG4lZSmLv4CfNX4Ko8CASum1hJv-qeXRFUBfHnj1aftZVutTHy6AUcQeGDUUQHKbVg9hHEi_8RrvzQZTmAbzp_bLrc8N10ufaYpLkNfcM9-ATcC9uFh8dzJiJAqzhC6pxibA_x07ZCpcWwaRQCa7Dle2FHo0Ac9IY7O3XQK34A1IZwLZv1OhX_UzE0aGHArybYklmPJL98ih-m6YEPQ3W-FQBkruDcQp7zDbGS6UlgPHSIl-3ywJxrrWHsUZ84Z1ckoeL7glsOe6_Sol8J2nkM8jJYI-aLr1GQoe9CXjJhEYWDt-GN_n4ZvOiQsxrvzyfY71FBhd9hnwLEDhtK-qr5TF6bGSmh9BIcHmNjLJ6jpTuSIvMD0vDA7G76Mrma5z-8UNRl4AQG2IuMizvN7vppIvWNSb-AW8miwhhCluXKCIygQr8nEbJOC3bwwddn2sYHRmJaDZsTppxgeKwBMLnmQqdOnocKZVDhybKpoa3ANEwrx-IBvvmq2j_3WT0zKWXbkmOS-w_0OCrzXger-VmMDkgKbgSdDaOJWSbq1OS6sjedPnJ6RBx81xesVWzffFQ8xv8YnK_WzA_TAA19feYnxFNme-p0ruzWs','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "hGsfiMFgKgXpwvUo.DmqCbboYT_HoF9H955UXUeEaFAEoCy35msU5AgxEAT25kjDLTc6bF6WCv4J4X1sR-T1Q8pS7ZEmxU5U6bNAgwaLIV4nTP-_QXTptYVnkZ3f2349qd7uuJMhYHx_EH1ckecwCFeBiSCms3Rw--XAVfSOw5gmGrEpEitgNUn4G3un8D_pahuHWqg13_dY0izZi2AKdYvEbB12kyr_qehqrehq4ahi1tX-4m8WOVDh-AFFldFnfwFmbYeYTj3KRQgnqw1I1Dab6tPTFctHpIfFflNW9f0tvqh1eE7CqOFve3AQzz86b_SnxpHit2R3BF_e-wglYC4Uz-UbIl0e0zwVLNw.TULi6hnhU-8cZ0Vfg15MHN0ogGlzLGFNV0FV13F5EAlB5yPpDegCd8FSNJ2jFkeMTo2C6Xr_fG4lZSmLv4CfNX4Ko8CASum1hJv-qeXRFUBfHnj1aftZVutTHy6AUcQeGDUUQHKbVg9hHEi_8RrvzQZTmAbzp_bLrc8N10ufaYpLkNfcM9-ATcC9uFh8dzJiJAqzhC6pxibA_x07ZCpcWwaRQCa7Dle2FHo0Ac9IY7O3XQK34A1IZwLZv1OhX_UzE0aGHArybYklmPJL98ih-m6YEPQ3W-FQBkruDcQp7zDbGS6UlgPHSIl-3ywJxrrWHsUZ84Z1ckoeL7glsOe6_Sol8J2nkM8jJYI-aLr1GQoe9CXjJhEYWDt-GN_n4ZvOiQsxrvzyfY71FBhd9hnwLEDhtK-qr5TF6bGSmh9BIcHmNjLJ6jpTuSIvMD0vDA7G76Mrma5z-8UNRl4AQG2IuMizvN7vppIvWNSb-AW8miwhhCluXKCIygQr8nEbJOC3bwwddn2sYHRmJaDZsTppxgeKwBMLnmQqdOnocKZVDhybKpoa3ANEwrx-IBvvmq2j_3WT0zKWXbkmOS-w_0OCrzXger-VmMDkgKbgSdDaOJWSbq1OS6sjedPnJ6RBx81xesVWzffFQ8xv8YnK_WzA_TAA19feYnxFNme-p0ruzWs",
  "payloadHash": "h_hRBfJ9x-bDaqHrQRPdCUqkk3zfnrFx8zlP_Mc5Z9Q",
  "signature": "TULi6hnhU-8cZ0Vfg15MHN0ogGlzLGFNV0FV13F5EAlB5yPpDegCd8FSNJ2jFkeMTo2C6Xr_fG4lZSmLv4CfNX4Ko8CASum1hJv-qeXRFUBfHnj1aftZVutTHy6AUcQeGDUUQHKbVg9hHEi_8RrvzQZTmAbzp_bLrc8N10ufaYpLkNfcM9-ATcC9uFh8dzJiJAqzhC6pxibA_x07ZCpcWwaRQCa7Dle2FHo0Ac9IY7O3XQK34A1IZwLZv1OhX_UzE0aGHArybYklmPJL98ih-m6YEPQ3W-FQBkruDcQp7zDbGS6UlgPHSIl-3ywJxrrWHsUZ84Z1ckoeL7glsOe6_Sol8J2nkM8jJYI-aLr1GQoe9CXjJhEYWDt-GN_n4ZvOiQsxrvzyfY71FBhd9hnwLEDhtK-qr5TF6bGSmh9BIcHmNjLJ6jpTuSIvMD0vDA7G76Mrma5z-8UNRl4AQG2IuMizvN7vppIvWNSb-AW8miwhhCluXKCIygQr8nEbJOC3bwwddn2sYHRmJaDZsTppxgeKwBMLnmQqdOnocKZVDhybKpoa3ANEwrx-IBvvmq2j_3WT0zKWXbkmOS-w_0OCrzXger-VmMDkgKbgSdDaOJWSbq1OS6sjedPnJ6RBx81xesVWzffFQ8xv8YnK_WzA_TAA19feYnxFNme-p0ruzWs",
  "createdAt": "2026-05-20T10:21:08.976Z"
}','Active','2026-05-20T10:21:09.028Z'),
 (6,9,'FSCLN772121664','qtBufh8OsWasOxprJiDD71_ijPFi2JzkuV4AwVg4vK8','772121664','2026-05-21','2027-05-21','qkeOK8FuAWSI6Dp8.SPfip4Y08MzHOJIJIkFjXs54qD-Nq5XKgYoY9zWoQeTAm2fuv1dYhKo2eT9LmvsZej3nG2StncVpcr31rmWUhrmYrK9eVXNQMCKQRy8aJZdAknlmyOgeXTl-doEuByzi2dy3hfpX8UjRNi45g7KErUZZ5vdBTC42_WCOdPDTGgux3fIOrXUUY1nwlmyvL18kvLEBZK9JKJDmPm2q91AA7RS5xZ5rGcU-ZnJrZNtgppawZlHWelVxOJzrfT1IRs6n7mk-h37YMm8FcyX4zbmPB60LUg9U1tKM-y1Awv06HNl7R62Q8TLyDvMEtFjm9IU95rOWH8I781v7bEJepSkTpw.A3XuOFn7gvaKBwaIyzpdXrsLMGAxCR15NpjSa4O8Esm4LfNfnA6Ch_oQL7h1k_pGB2okSxH6GraquUWv-bR1PJWzSfYXg6n4VU5wA43U2xD1LV1OXms0CUJLyaEqioF5_4PKSnrqpDtkd4e5Y4LfNNpT2laQ_ABTD42gQxWmUZI8YK2kLHyDEpEThwdvLYbft-lvVfQgOLnptrIhX29IN9ij9s0AP76BYVvTiH4y_GN0L4cNajIFBNmVwUewBySY1VHMr52dff5a4unst3-877qDTJerLNpHMOaCDXzSWjouz1DygfxeqOfLCYhpHrp18UMFtb-CHdh907NBwRnynjP7CH4PhAAnZ6WV_HRpd6Y7YGoi4ibaSoKzluQZ61Lem0b-O0bWPJs3gw8Nv7-yF3fhutVcfGmv4v5urb8-5uRUwvIpmCxKWBvGgRqN8NDCyqA2DtG0ZuXNptdD5dE5V78LCklLeHUNaQqFxGNqJOsLmsq2Oxq9o0oyDSYWSixS63PvmBKGfVqsoCIhcdb3UuB7A56G1KZIgAtrswxF6BTd5wrdpUoZ6P34IBTMD6QMfAe1xG51E8qSG2k3_p9VbGHE2xjJoX3lofNTUtx8VQA_zwxvnZd_kjfCtXlFkZJyg5gF8uuFT9JdgcOf0eMUVagqO0sa3jnPRRqSnmbYoO4','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "qkeOK8FuAWSI6Dp8.SPfip4Y08MzHOJIJIkFjXs54qD-Nq5XKgYoY9zWoQeTAm2fuv1dYhKo2eT9LmvsZej3nG2StncVpcr31rmWUhrmYrK9eVXNQMCKQRy8aJZdAknlmyOgeXTl-doEuByzi2dy3hfpX8UjRNi45g7KErUZZ5vdBTC42_WCOdPDTGgux3fIOrXUUY1nwlmyvL18kvLEBZK9JKJDmPm2q91AA7RS5xZ5rGcU-ZnJrZNtgppawZlHWelVxOJzrfT1IRs6n7mk-h37YMm8FcyX4zbmPB60LUg9U1tKM-y1Awv06HNl7R62Q8TLyDvMEtFjm9IU95rOWH8I781v7bEJepSkTpw.A3XuOFn7gvaKBwaIyzpdXrsLMGAxCR15NpjSa4O8Esm4LfNfnA6Ch_oQL7h1k_pGB2okSxH6GraquUWv-bR1PJWzSfYXg6n4VU5wA43U2xD1LV1OXms0CUJLyaEqioF5_4PKSnrqpDtkd4e5Y4LfNNpT2laQ_ABTD42gQxWmUZI8YK2kLHyDEpEThwdvLYbft-lvVfQgOLnptrIhX29IN9ij9s0AP76BYVvTiH4y_GN0L4cNajIFBNmVwUewBySY1VHMr52dff5a4unst3-877qDTJerLNpHMOaCDXzSWjouz1DygfxeqOfLCYhpHrp18UMFtb-CHdh907NBwRnynjP7CH4PhAAnZ6WV_HRpd6Y7YGoi4ibaSoKzluQZ61Lem0b-O0bWPJs3gw8Nv7-yF3fhutVcfGmv4v5urb8-5uRUwvIpmCxKWBvGgRqN8NDCyqA2DtG0ZuXNptdD5dE5V78LCklLeHUNaQqFxGNqJOsLmsq2Oxq9o0oyDSYWSixS63PvmBKGfVqsoCIhcdb3UuB7A56G1KZIgAtrswxF6BTd5wrdpUoZ6P34IBTMD6QMfAe1xG51E8qSG2k3_p9VbGHE2xjJoX3lofNTUtx8VQA_zwxvnZd_kjfCtXlFkZJyg5gF8uuFT9JdgcOf0eMUVagqO0sa3jnPRRqSnmbYoO4",
  "payloadHash": "1VmctzSj7yKlIMuhGfGN0jSGydbWVkTuzFIYEIOqXHg",
  "signature": "A3XuOFn7gvaKBwaIyzpdXrsLMGAxCR15NpjSa4O8Esm4LfNfnA6Ch_oQL7h1k_pGB2okSxH6GraquUWv-bR1PJWzSfYXg6n4VU5wA43U2xD1LV1OXms0CUJLyaEqioF5_4PKSnrqpDtkd4e5Y4LfNNpT2laQ_ABTD42gQxWmUZI8YK2kLHyDEpEThwdvLYbft-lvVfQgOLnptrIhX29IN9ij9s0AP76BYVvTiH4y_GN0L4cNajIFBNmVwUewBySY1VHMr52dff5a4unst3-877qDTJerLNpHMOaCDXzSWjouz1DygfxeqOfLCYhpHrp18UMFtb-CHdh907NBwRnynjP7CH4PhAAnZ6WV_HRpd6Y7YGoi4ibaSoKzluQZ61Lem0b-O0bWPJs3gw8Nv7-yF3fhutVcfGmv4v5urb8-5uRUwvIpmCxKWBvGgRqN8NDCyqA2DtG0ZuXNptdD5dE5V78LCklLeHUNaQqFxGNqJOsLmsq2Oxq9o0oyDSYWSixS63PvmBKGfVqsoCIhcdb3UuB7A56G1KZIgAtrswxF6BTd5wrdpUoZ6P34IBTMD6QMfAe1xG51E8qSG2k3_p9VbGHE2xjJoX3lofNTUtx8VQA_zwxvnZd_kjfCtXlFkZJyg5gF8uuFT9JdgcOf0eMUVagqO0sa3jnPRRqSnmbYoO4",
  "createdAt": "2026-05-21T07:53:42.047Z"
}','Active','2026-05-21T07:53:42.092Z'),
 (7,1,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-21','2027-05-21','el4Zp57QIvFPJlfo.YFKyV7Nq2YO2tBrDa478Xivfmf2r7Plw7UiuYXEoNm_2N_4U1cGe1cbz9v3znZSY4YJoJgXZHKgNnHJ6wjwIZb-oyE9jY_aFpsZTrdkG8tnczytZiRVEhDp64b_SHEgpzyfqFjBKFF0V_ha7KP7KKZ2ekD3xBxsglyZytghxTqfn3meCrpmBJpHM7iWUSbYz_VXydO_9_pZD8OtaKoM7ha9nuenv3fjbKGHNP8ExL_OVTthio-TrZvSdg4lPu-Di24pO0_Ssq69ZoksOd1Y2QwpCNoS8-dXW7DWX5wt6IINuEsak6FXUfL_e10l0uNv5gGIFxPd5EX3Te4FQvvBPzQ.EO1LjQOxiPoeiv8dRZ0y1MJiCDTZy98XMOD2rH2RD8pVnCxEl4kI30nDiTqnfEPFxxXdD67Jf28Ae99K89BDpcBVN_Y9x11rGJwbv5F5jCBfGzEAw5hhpeIM22nuyt7kaHNvRWZcdnpBtQF_nwwR8iwBUX0X9_EypecLd_nS0sB5U9ouA0VGPXwFTHmP-7V-UOaUHhHrUCSbmrztcIz_62csgnyWbwAdcfvBASXOA23mNDHtnb-gPI5-c7qre4VsMwHugLisAF8MrZtHYMStRoOsgZM3VzkHo44UyDrEpgSsCfTz_foU-k5sdGDTmQ2VUOMZvOuKsmVWTbZVnu741-QOA2Uz8khPkN6kqRt1sxTxdtwemt3x6kDDlUmM0NuCfaI6-7fXepuW48067lbm7rYVbTJTFxQ4vyw-rrjVbz1o7-rLgkdYdRacJnUIsDoFS-wcOIDhUJb-23Wx41YdBY9XYTsN2YwWpUt0GxexMUWh8zwhmHVvX3xU3nqvADTmzcKdZdADYEk_QSyb_0OKehzZY5n_EfRt77ZghP0-OzK3KBq0S8XIBQSmbs6qawULEtp7dfsgHvVhWupP4enHDRW0PqR_grDTGuSkAaOk5RokuAwP2AgMTtjCjk8UesuprM3kqijpJE095EoJE5psKOc-skMVh6sfwbWhwFFhGB4','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "el4Zp57QIvFPJlfo.YFKyV7Nq2YO2tBrDa478Xivfmf2r7Plw7UiuYXEoNm_2N_4U1cGe1cbz9v3znZSY4YJoJgXZHKgNnHJ6wjwIZb-oyE9jY_aFpsZTrdkG8tnczytZiRVEhDp64b_SHEgpzyfqFjBKFF0V_ha7KP7KKZ2ekD3xBxsglyZytghxTqfn3meCrpmBJpHM7iWUSbYz_VXydO_9_pZD8OtaKoM7ha9nuenv3fjbKGHNP8ExL_OVTthio-TrZvSdg4lPu-Di24pO0_Ssq69ZoksOd1Y2QwpCNoS8-dXW7DWX5wt6IINuEsak6FXUfL_e10l0uNv5gGIFxPd5EX3Te4FQvvBPzQ.EO1LjQOxiPoeiv8dRZ0y1MJiCDTZy98XMOD2rH2RD8pVnCxEl4kI30nDiTqnfEPFxxXdD67Jf28Ae99K89BDpcBVN_Y9x11rGJwbv5F5jCBfGzEAw5hhpeIM22nuyt7kaHNvRWZcdnpBtQF_nwwR8iwBUX0X9_EypecLd_nS0sB5U9ouA0VGPXwFTHmP-7V-UOaUHhHrUCSbmrztcIz_62csgnyWbwAdcfvBASXOA23mNDHtnb-gPI5-c7qre4VsMwHugLisAF8MrZtHYMStRoOsgZM3VzkHo44UyDrEpgSsCfTz_foU-k5sdGDTmQ2VUOMZvOuKsmVWTbZVnu741-QOA2Uz8khPkN6kqRt1sxTxdtwemt3x6kDDlUmM0NuCfaI6-7fXepuW48067lbm7rYVbTJTFxQ4vyw-rrjVbz1o7-rLgkdYdRacJnUIsDoFS-wcOIDhUJb-23Wx41YdBY9XYTsN2YwWpUt0GxexMUWh8zwhmHVvX3xU3nqvADTmzcKdZdADYEk_QSyb_0OKehzZY5n_EfRt77ZghP0-OzK3KBq0S8XIBQSmbs6qawULEtp7dfsgHvVhWupP4enHDRW0PqR_grDTGuSkAaOk5RokuAwP2AgMTtjCjk8UesuprM3kqijpJE095EoJE5psKOc-skMVh6sfwbWhwFFhGB4",
  "payloadHash": "0O9GvtSq_jLU6-zOh6dosUjYSaVe4ILLfQ7MRxGu2LQ",
  "signature": "EO1LjQOxiPoeiv8dRZ0y1MJiCDTZy98XMOD2rH2RD8pVnCxEl4kI30nDiTqnfEPFxxXdD67Jf28Ae99K89BDpcBVN_Y9x11rGJwbv5F5jCBfGzEAw5hhpeIM22nuyt7kaHNvRWZcdnpBtQF_nwwR8iwBUX0X9_EypecLd_nS0sB5U9ouA0VGPXwFTHmP-7V-UOaUHhHrUCSbmrztcIz_62csgnyWbwAdcfvBASXOA23mNDHtnb-gPI5-c7qre4VsMwHugLisAF8MrZtHYMStRoOsgZM3VzkHo44UyDrEpgSsCfTz_foU-k5sdGDTmQ2VUOMZvOuKsmVWTbZVnu741-QOA2Uz8khPkN6kqRt1sxTxdtwemt3x6kDDlUmM0NuCfaI6-7fXepuW48067lbm7rYVbTJTFxQ4vyw-rrjVbz1o7-rLgkdYdRacJnUIsDoFS-wcOIDhUJb-23Wx41YdBY9XYTsN2YwWpUt0GxexMUWh8zwhmHVvX3xU3nqvADTmzcKdZdADYEk_QSyb_0OKehzZY5n_EfRt77ZghP0-OzK3KBq0S8XIBQSmbs6qawULEtp7dfsgHvVhWupP4enHDRW0PqR_grDTGuSkAaOk5RokuAwP2AgMTtjCjk8UesuprM3kqijpJE095EoJE5psKOc-skMVh6sfwbWhwFFhGB4",
  "createdAt": "2026-05-21T11:57:19.261Z"
}','Active','2026-05-21T11:57:19.394Z'),
 (8,11,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-21','2027-05-21','EA-oftCaT8Qg5F_L.8gagV7Z7tcp0FR94kku5kSNNgSbH4KBLwUAcMkFOx9B8P7fJqtcEXRpeyMzVRD5aykyXBwaZwKBSGDWS2x8t06wIgxcPeDDXBRSMVMOIno-VSLMCLntM9DzQC-gUZVFs0ogK-tK2ez1-eA3cFFKkHOctmI3cfOjULKjeejpYFvV3JS9ASzMmymVGRHJGHquO2Al56B7Neqp6q-uT1s3VLVep72-HqjCcapV5ZzQqsgfYGX73jF9z31VLs_M6237H69iosvfQjWFSzBE-xOHVLj5lrWeP61P2po4OpJfE_54CDDasH3MOocOquYg5XEn1s6-7f8z2LoJTaz2q9etmZw.N9Kqql9T5y2Be99sm0gveJ0WSxLv4fVmjYN43T7tNysFAbPfgalaDrCM-IqINqyMriJWgUGLwZ8Y0IQMRLhGk96K49ex12aVoAYwT2Ilvt3rhSBQaPr4_Sq_81Dmf9aab_eZ-r7WiYEHUuqcdDE9PRQrWnyOIU6MeLXZPFCQVcR6lDVAbsUuRk7YhvyqTbvYdnN3tRHfIkQ8WqUnqt4DXRSI4aaphY3kt73p9d1VzG6GSe0_E37UsOFEfnoOUJYpUq2uovupohgLGFf5-BzxS4qrf6QQgZg4sZ0qE5JntB47HpOsFB3aIFaC_sunWxJrMCBdZLZJse6nVcUI2jxnrZSLZ9f_IACHInige9n76BMnkU9xTBftSxWIs-XYztpyvMji7lHiK1lJIC9erz9g2hR_9SQoFrmZZbMIIu3lEvFs6Mf_bL3HxGEGhEa4gNFehBJgkSOjrQvAEnM3ZHsKZATv2RW_JM2_ur7FY5LrHDgD0LQOrDIorAI2w_NlPpAKi08snLDW0m0b_Nnh4MlPmmNGqM4sXfDuLsdqC3xOA8XynUmjsm1GwMg8b9x_Z0BXcvPk1VctiOhTaQCodF9kqFndgOQfjRBIHpDdTOG_qxhsxEihCsSYGk6qc2ocQyzkQs5O4nV_KRhK1RGOZ4Mi0CZ9ZzynQTCo_adOc92kDcQ','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "EA-oftCaT8Qg5F_L.8gagV7Z7tcp0FR94kku5kSNNgSbH4KBLwUAcMkFOx9B8P7fJqtcEXRpeyMzVRD5aykyXBwaZwKBSGDWS2x8t06wIgxcPeDDXBRSMVMOIno-VSLMCLntM9DzQC-gUZVFs0ogK-tK2ez1-eA3cFFKkHOctmI3cfOjULKjeejpYFvV3JS9ASzMmymVGRHJGHquO2Al56B7Neqp6q-uT1s3VLVep72-HqjCcapV5ZzQqsgfYGX73jF9z31VLs_M6237H69iosvfQjWFSzBE-xOHVLj5lrWeP61P2po4OpJfE_54CDDasH3MOocOquYg5XEn1s6-7f8z2LoJTaz2q9etmZw.N9Kqql9T5y2Be99sm0gveJ0WSxLv4fVmjYN43T7tNysFAbPfgalaDrCM-IqINqyMriJWgUGLwZ8Y0IQMRLhGk96K49ex12aVoAYwT2Ilvt3rhSBQaPr4_Sq_81Dmf9aab_eZ-r7WiYEHUuqcdDE9PRQrWnyOIU6MeLXZPFCQVcR6lDVAbsUuRk7YhvyqTbvYdnN3tRHfIkQ8WqUnqt4DXRSI4aaphY3kt73p9d1VzG6GSe0_E37UsOFEfnoOUJYpUq2uovupohgLGFf5-BzxS4qrf6QQgZg4sZ0qE5JntB47HpOsFB3aIFaC_sunWxJrMCBdZLZJse6nVcUI2jxnrZSLZ9f_IACHInige9n76BMnkU9xTBftSxWIs-XYztpyvMji7lHiK1lJIC9erz9g2hR_9SQoFrmZZbMIIu3lEvFs6Mf_bL3HxGEGhEa4gNFehBJgkSOjrQvAEnM3ZHsKZATv2RW_JM2_ur7FY5LrHDgD0LQOrDIorAI2w_NlPpAKi08snLDW0m0b_Nnh4MlPmmNGqM4sXfDuLsdqC3xOA8XynUmjsm1GwMg8b9x_Z0BXcvPk1VctiOhTaQCodF9kqFndgOQfjRBIHpDdTOG_qxhsxEihCsSYGk6qc2ocQyzkQs5O4nV_KRhK1RGOZ4Mi0CZ9ZzynQTCo_adOc92kDcQ",
  "payloadHash": "ex91uBsQ6pIJnMmvIw6nybfmMX3_0OVYf4OZurGLG9c",
  "signature": "N9Kqql9T5y2Be99sm0gveJ0WSxLv4fVmjYN43T7tNysFAbPfgalaDrCM-IqINqyMriJWgUGLwZ8Y0IQMRLhGk96K49ex12aVoAYwT2Ilvt3rhSBQaPr4_Sq_81Dmf9aab_eZ-r7WiYEHUuqcdDE9PRQrWnyOIU6MeLXZPFCQVcR6lDVAbsUuRk7YhvyqTbvYdnN3tRHfIkQ8WqUnqt4DXRSI4aaphY3kt73p9d1VzG6GSe0_E37UsOFEfnoOUJYpUq2uovupohgLGFf5-BzxS4qrf6QQgZg4sZ0qE5JntB47HpOsFB3aIFaC_sunWxJrMCBdZLZJse6nVcUI2jxnrZSLZ9f_IACHInige9n76BMnkU9xTBftSxWIs-XYztpyvMji7lHiK1lJIC9erz9g2hR_9SQoFrmZZbMIIu3lEvFs6Mf_bL3HxGEGhEa4gNFehBJgkSOjrQvAEnM3ZHsKZATv2RW_JM2_ur7FY5LrHDgD0LQOrDIorAI2w_NlPpAKi08snLDW0m0b_Nnh4MlPmmNGqM4sXfDuLsdqC3xOA8XynUmjsm1GwMg8b9x_Z0BXcvPk1VctiOhTaQCodF9kqFndgOQfjRBIHpDdTOG_qxhsxEihCsSYGk6qc2ocQyzkQs5O4nV_KRhK1RGOZ4Mi0CZ9ZzynQTCo_adOc92kDcQ",
  "createdAt": "2026-05-21T12:42:06.220Z"
}','Active','2026-05-21T12:42:06.288Z'),
 (9,10,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-21','2026-05-21','j36wCG4-udW9e9IE.wECZ0hXc6BUXVPWsjAk4ZTT7r_lP_IUPZV4iaYejqa0ToCFscVuKGBsBW0ytQ_8DZCJWcl_w7k21ezixvszeHsJ428X4VMzqDvYJqt2pWkcGwSA67DXsLGTujk-iDPOOJCahWLDyP1zaCt1en00IMYwF4S7jFTLNhOhMR9nuP0LFFpdhRWPQxz4S_lr5fizF_mKb3vrt1C9cLaCxEKxdz4DebtOG3zecMUz2D78CT0Ao-DxwjQODuUS-uHvZjVb0Ca5SruN342WL5tgqV49_ct8sNYcAqMINNoI5250FCUMZ2Uo8rA30brEU7-uNizzxbjLuULHItzXafjxbixdaGQ.EW1EtmGT-r259dcY2TS5Ok7QMMfNx3VB-FSSxu0CUWp4iRcGV3KwE1Yn3SCzKRadVlELtlIe58gYOMUym3hBJl83Rl2Xd2gOOygoXKG6AM3CDFjuqLSU9lpLAgy1ZDL_b25nnIJS2-I5-ByZDQBfZxvSSXH3DlnHmsxc9qHkKEdPK808lgxEGIapiUzOiZd7zts-TbcP_WA6_BHcD07TxjTretNFYXChQEoqDM5UuwCwgaLpXWHyoZ_fvEQrBH5HUU2T76xZ-0CE81Jts3eCkXxTIFb942hOjZ2y74Yryvtr3268VsKq4_FlhyCQ0jchfPMTgNMrTqHOPA1uy37dYkQHyFrNSuerZeXRyXomjWjcFCQRCdT5eitgc5Gb8r5OQNjsoO0baEPomzAhoFD1wy3m2GpBZh2nBL7zzBqLA-FotOQx9Oo0DBdaQPXYrDY8P028Coyxdz5OKXQsdw9yWOLbPxGxokJqLtthwTgErXlZkDnhtDeN7z2shyW2E69d-TrbkB9o0zNEZUEugsvUang5ODJBR-NGoVRf1qV2D6-VVmlPbq8dcEw48J04UCDrX7NLoZg-adgwyilgYoKLl2AO0Uvu6rgQfbNHs_daW5ZDWc24xt5YMUqwXmSvYklqKyzRH-CcsAP90_3sqcrmLxfIiy9lxEDR6FU0D6dm9dw','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "j36wCG4-udW9e9IE.wECZ0hXc6BUXVPWsjAk4ZTT7r_lP_IUPZV4iaYejqa0ToCFscVuKGBsBW0ytQ_8DZCJWcl_w7k21ezixvszeHsJ428X4VMzqDvYJqt2pWkcGwSA67DXsLGTujk-iDPOOJCahWLDyP1zaCt1en00IMYwF4S7jFTLNhOhMR9nuP0LFFpdhRWPQxz4S_lr5fizF_mKb3vrt1C9cLaCxEKxdz4DebtOG3zecMUz2D78CT0Ao-DxwjQODuUS-uHvZjVb0Ca5SruN342WL5tgqV49_ct8sNYcAqMINNoI5250FCUMZ2Uo8rA30brEU7-uNizzxbjLuULHItzXafjxbixdaGQ.EW1EtmGT-r259dcY2TS5Ok7QMMfNx3VB-FSSxu0CUWp4iRcGV3KwE1Yn3SCzKRadVlELtlIe58gYOMUym3hBJl83Rl2Xd2gOOygoXKG6AM3CDFjuqLSU9lpLAgy1ZDL_b25nnIJS2-I5-ByZDQBfZxvSSXH3DlnHmsxc9qHkKEdPK808lgxEGIapiUzOiZd7zts-TbcP_WA6_BHcD07TxjTretNFYXChQEoqDM5UuwCwgaLpXWHyoZ_fvEQrBH5HUU2T76xZ-0CE81Jts3eCkXxTIFb942hOjZ2y74Yryvtr3268VsKq4_FlhyCQ0jchfPMTgNMrTqHOPA1uy37dYkQHyFrNSuerZeXRyXomjWjcFCQRCdT5eitgc5Gb8r5OQNjsoO0baEPomzAhoFD1wy3m2GpBZh2nBL7zzBqLA-FotOQx9Oo0DBdaQPXYrDY8P028Coyxdz5OKXQsdw9yWOLbPxGxokJqLtthwTgErXlZkDnhtDeN7z2shyW2E69d-TrbkB9o0zNEZUEugsvUang5ODJBR-NGoVRf1qV2D6-VVmlPbq8dcEw48J04UCDrX7NLoZg-adgwyilgYoKLl2AO0Uvu6rgQfbNHs_daW5ZDWc24xt5YMUqwXmSvYklqKyzRH-CcsAP90_3sqcrmLxfIiy9lxEDR6FU0D6dm9dw",
  "payloadHash": "OsGLUfsihlMaVBPvn5KKT5qkDF_TGYhbOX4VdIoSmPw",
  "signature": "EW1EtmGT-r259dcY2TS5Ok7QMMfNx3VB-FSSxu0CUWp4iRcGV3KwE1Yn3SCzKRadVlELtlIe58gYOMUym3hBJl83Rl2Xd2gOOygoXKG6AM3CDFjuqLSU9lpLAgy1ZDL_b25nnIJS2-I5-ByZDQBfZxvSSXH3DlnHmsxc9qHkKEdPK808lgxEGIapiUzOiZd7zts-TbcP_WA6_BHcD07TxjTretNFYXChQEoqDM5UuwCwgaLpXWHyoZ_fvEQrBH5HUU2T76xZ-0CE81Jts3eCkXxTIFb942hOjZ2y74Yryvtr3268VsKq4_FlhyCQ0jchfPMTgNMrTqHOPA1uy37dYkQHyFrNSuerZeXRyXomjWjcFCQRCdT5eitgc5Gb8r5OQNjsoO0baEPomzAhoFD1wy3m2GpBZh2nBL7zzBqLA-FotOQx9Oo0DBdaQPXYrDY8P028Coyxdz5OKXQsdw9yWOLbPxGxokJqLtthwTgErXlZkDnhtDeN7z2shyW2E69d-TrbkB9o0zNEZUEugsvUang5ODJBR-NGoVRf1qV2D6-VVmlPbq8dcEw48J04UCDrX7NLoZg-adgwyilgYoKLl2AO0Uvu6rgQfbNHs_daW5ZDWc24xt5YMUqwXmSvYklqKyzRH-CcsAP90_3sqcrmLxfIiy9lxEDR6FU0D6dm9dw",
  "createdAt": "2026-05-21T12:43:14.740Z"
}','Expired','2026-05-21T12:43:14.771Z'),
 (10,10,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-21','2027-05-21','1kNVCECooX6Bx4RC.mopKRRTBdw0cQlZOPK8rDoGSHfry8ypuPvgTGTJSwQsJ2UHzNQePwQaIF5VFydW7ecQM2Qokw--6nAkQ8o7eLcSs9Ei6ltkZJdM_Vy427FPF7sGl9UVgk7CXM-edUNOPWH3FgvohGkG_bPLcBf-svFI9SAJ795sU2-fqZxknhRh-6ve1aWxUEHngub1R50XfL_QvEK1MvOZjTPqAoQGp7bTv01dPocYHpW35gK5Z5VY7rII9oh0zyCIxv1HLa8qWf45Mek84ZIyueCdhKA6lFx0RhH-G41v02yJSVHGKNkKawkSiRNsodITZ4x0uPj2sqEt21BNbBJn9vo7pNGyOCQ.Hayw2UbEt2J-9T4VmLAIrJE7vbbrNXYUXjhnJUqcxwAUStMpeSPxHX-inDL1QLUTjT4UP2GS7HFxIUYSLmEXSpL6rEHxC2LK50QINV89K4wP2QuONiQkj5VYdrEiao85DNrbxdgxkTHTxRr0UgG_Cbb6fJ9EmIcINQ_O51gqrauaBGXkHK4h-zIqhXqxEtRvil1VlWevZhuhHkMsmuyl1o4zVr9fOe8nC2G8oMBaoENSKiM0LSl4FBZU0EiispF35vAY7F8Qof5CtZmkLgrPxBnVVymw7egtdPkmiRYFIxHRYQ7llF8j5pQQzr1iX6fjZ4-XmotcM9KSEnjRHL-W30roiCkgB19mBvSzFSgmybtMaRTad4JIQdnMhX--gYjxLdWWGHDbLSWD3YTjp-ksbTxG1I8y7WZVhj_9Hqcv12esgwHNvuSEy87aqar57P27m7rk_ozElASdZh0Xjp9csel5Z3j5w_XQ_-GhmkpsH9ca93264ueUwseiO3JqAvm5HE93HWLjYSlIcVCrJsUGxf3QS95iArgnbnM9uJsBKXe6EizzvXBe5aeqRqXTuGNQ6hqctaz2ZyF6ZY8F5p6MigtQ2ezaxNQ5lsXoA88PFUCH6smxYCOegynK_KFghfsb8JDFVOP321Z1hWRCUMVs0aKkmRgzVDI6I1yWlXw34aQ','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "1kNVCECooX6Bx4RC.mopKRRTBdw0cQlZOPK8rDoGSHfry8ypuPvgTGTJSwQsJ2UHzNQePwQaIF5VFydW7ecQM2Qokw--6nAkQ8o7eLcSs9Ei6ltkZJdM_Vy427FPF7sGl9UVgk7CXM-edUNOPWH3FgvohGkG_bPLcBf-svFI9SAJ795sU2-fqZxknhRh-6ve1aWxUEHngub1R50XfL_QvEK1MvOZjTPqAoQGp7bTv01dPocYHpW35gK5Z5VY7rII9oh0zyCIxv1HLa8qWf45Mek84ZIyueCdhKA6lFx0RhH-G41v02yJSVHGKNkKawkSiRNsodITZ4x0uPj2sqEt21BNbBJn9vo7pNGyOCQ.Hayw2UbEt2J-9T4VmLAIrJE7vbbrNXYUXjhnJUqcxwAUStMpeSPxHX-inDL1QLUTjT4UP2GS7HFxIUYSLmEXSpL6rEHxC2LK50QINV89K4wP2QuONiQkj5VYdrEiao85DNrbxdgxkTHTxRr0UgG_Cbb6fJ9EmIcINQ_O51gqrauaBGXkHK4h-zIqhXqxEtRvil1VlWevZhuhHkMsmuyl1o4zVr9fOe8nC2G8oMBaoENSKiM0LSl4FBZU0EiispF35vAY7F8Qof5CtZmkLgrPxBnVVymw7egtdPkmiRYFIxHRYQ7llF8j5pQQzr1iX6fjZ4-XmotcM9KSEnjRHL-W30roiCkgB19mBvSzFSgmybtMaRTad4JIQdnMhX--gYjxLdWWGHDbLSWD3YTjp-ksbTxG1I8y7WZVhj_9Hqcv12esgwHNvuSEy87aqar57P27m7rk_ozElASdZh0Xjp9csel5Z3j5w_XQ_-GhmkpsH9ca93264ueUwseiO3JqAvm5HE93HWLjYSlIcVCrJsUGxf3QS95iArgnbnM9uJsBKXe6EizzvXBe5aeqRqXTuGNQ6hqctaz2ZyF6ZY8F5p6MigtQ2ezaxNQ5lsXoA88PFUCH6smxYCOegynK_KFghfsb8JDFVOP321Z1hWRCUMVs0aKkmRgzVDI6I1yWlXw34aQ",
  "payloadHash": "vIkxuH8uvTW0WiJmRx6XL7Ta1L7azzrSQ3VPkC8WvOQ",
  "signature": "Hayw2UbEt2J-9T4VmLAIrJE7vbbrNXYUXjhnJUqcxwAUStMpeSPxHX-inDL1QLUTjT4UP2GS7HFxIUYSLmEXSpL6rEHxC2LK50QINV89K4wP2QuONiQkj5VYdrEiao85DNrbxdgxkTHTxRr0UgG_Cbb6fJ9EmIcINQ_O51gqrauaBGXkHK4h-zIqhXqxEtRvil1VlWevZhuhHkMsmuyl1o4zVr9fOe8nC2G8oMBaoENSKiM0LSl4FBZU0EiispF35vAY7F8Qof5CtZmkLgrPxBnVVymw7egtdPkmiRYFIxHRYQ7llF8j5pQQzr1iX6fjZ4-XmotcM9KSEnjRHL-W30roiCkgB19mBvSzFSgmybtMaRTad4JIQdnMhX--gYjxLdWWGHDbLSWD3YTjp-ksbTxG1I8y7WZVhj_9Hqcv12esgwHNvuSEy87aqar57P27m7rk_ozElASdZh0Xjp9csel5Z3j5w_XQ_-GhmkpsH9ca93264ueUwseiO3JqAvm5HE93HWLjYSlIcVCrJsUGxf3QS95iArgnbnM9uJsBKXe6EizzvXBe5aeqRqXTuGNQ6hqctaz2ZyF6ZY8F5p6MigtQ2ezaxNQ5lsXoA88PFUCH6smxYCOegynK_KFghfsb8JDFVOP321Z1hWRCUMVs0aKkmRgzVDI6I1yWlXw34aQ",
  "createdAt": "2026-05-21T12:43:36.066Z"
}','Active','2026-05-21T12:43:36.109Z'),
 (11,12,'FSCLN725635728','OXMkC3J7lpr-MMrHELOqVG0FvNa77KjT_M-8dVuZGmE','725635728','2026-05-22','2026-05-22','vD0KqCCQ5I8hXZ_d.IXM2CgmT13vE-XBW_vc7GWzgQiqijxjfOEvyve2ZdXlqljOtYb1QgbWajIyrsuRaoJahpPKNxIivDS-aJGUMhEM39NNXDqOvldOKZDS9EmrKirwoWPfJ_A7eoMHiCbJbzV6UMLe8NrYXQt-bLpww5GvDKBtMrnN2S70-Se61MNqn1iLNtEP7ELsuTOv2qRmjHR_EsMRvu497ANOqUJF004ACSy-fbz-CbQAJX-adGwiTaFqCVgPSld17WRD6ALXtlnUCqyZIFwwP3198H-buUX5DfPoJHYDEerl-Nu_fnhfZ0ryNYDrTx-Y7MnZ6GvWVJJe3K-5rxfK_pmf-6wh0NA.TC94b1nX-fi5yd-f7fvdK94-eU9McLkufGd9ZelqnQ2aE41dr-UrqlxfaGw3ATZsvzN4eGoblCDTW9i477QoSc7AbCOrAj4oqt_ssHiAvVtuF-Vu9mEWz6nnSfo4ZJVAtGlNIej8poCKzz0rdZVFUFXOEYcaMJYMnNSYEwqL151u3iV5Mu4IWHtwxFesBB0YbE7Lz9FmU2pFaiPPBHp7kaDucKftnbEtl_vyHnIbgest_ao3Fra_p0l_HrOYXjpG_YcMzFOoRjS_TZIX_vRm_4qPothXwQV1FM0_5c90rOpi1PJ-4uwQthKmy_Of2xPLFDKPYMIStzrGeEqS7tV9iNornzZNYuGSPQqvfKDPk3EsqvgeMWRUQNBB1EeIfb6mAKiaF7qXs5Hx8KIIz3HzZU_Kvz710UZ9CQU3Klou3zeCZWRmV99TZ2pt_Dp1K3pgMmD-8bEKUAxZ-A1g4tlvfio6KlrqSbHE3vFHnDyrP0mf1-WJamNDncErem1bVkJLdUqfftZrwNbPRxg-suiE7FyOyqkJoDIG4E3VoMMRVfHEbjwDdjh8ZV6-8dZeCUjY7wx3wJ50S0D1gihW8Iyw3oC7av0-9IpxMYLtL7PQHrNxw5l8TWRH2LlO3rknTRBl5YgQHPLvXfVPMDm6o3N-mtILRrygrTrI0n8tYbGLoec','{
  "type": "AR_INFOTECH_LICENSE",
  "version": 1,
  "algorithm": "AES-256-GCM + RSA-SHA256",
  "signatureAlgorithm": "RSA-SHA256",
  "licenseKey": "vD0KqCCQ5I8hXZ_d.IXM2CgmT13vE-XBW_vc7GWzgQiqijxjfOEvyve2ZdXlqljOtYb1QgbWajIyrsuRaoJahpPKNxIivDS-aJGUMhEM39NNXDqOvldOKZDS9EmrKirwoWPfJ_A7eoMHiCbJbzV6UMLe8NrYXQt-bLpww5GvDKBtMrnN2S70-Se61MNqn1iLNtEP7ELsuTOv2qRmjHR_EsMRvu497ANOqUJF004ACSy-fbz-CbQAJX-adGwiTaFqCVgPSld17WRD6ALXtlnUCqyZIFwwP3198H-buUX5DfPoJHYDEerl-Nu_fnhfZ0ryNYDrTx-Y7MnZ6GvWVJJe3K-5rxfK_pmf-6wh0NA.TC94b1nX-fi5yd-f7fvdK94-eU9McLkufGd9ZelqnQ2aE41dr-UrqlxfaGw3ATZsvzN4eGoblCDTW9i477QoSc7AbCOrAj4oqt_ssHiAvVtuF-Vu9mEWz6nnSfo4ZJVAtGlNIej8poCKzz0rdZVFUFXOEYcaMJYMnNSYEwqL151u3iV5Mu4IWHtwxFesBB0YbE7Lz9FmU2pFaiPPBHp7kaDucKftnbEtl_vyHnIbgest_ao3Fra_p0l_HrOYXjpG_YcMzFOoRjS_TZIX_vRm_4qPothXwQV1FM0_5c90rOpi1PJ-4uwQthKmy_Of2xPLFDKPYMIStzrGeEqS7tV9iNornzZNYuGSPQqvfKDPk3EsqvgeMWRUQNBB1EeIfb6mAKiaF7qXs5Hx8KIIz3HzZU_Kvz710UZ9CQU3Klou3zeCZWRmV99TZ2pt_Dp1K3pgMmD-8bEKUAxZ-A1g4tlvfio6KlrqSbHE3vFHnDyrP0mf1-WJamNDncErem1bVkJLdUqfftZrwNbPRxg-suiE7FyOyqkJoDIG4E3VoMMRVfHEbjwDdjh8ZV6-8dZeCUjY7wx3wJ50S0D1gihW8Iyw3oC7av0-9IpxMYLtL7PQHrNxw5l8TWRH2LlO3rknTRBl5YgQHPLvXfVPMDm6o3N-mtILRrygrTrI0n8tYbGLoec",
  "payloadHash": "QhF3DgSOBx7PXnF-rjZWp68xaIvK82tmKhUiaw4E9Mg",
  "signature": "TC94b1nX-fi5yd-f7fvdK94-eU9McLkufGd9ZelqnQ2aE41dr-UrqlxfaGw3ATZsvzN4eGoblCDTW9i477QoSc7AbCOrAj4oqt_ssHiAvVtuF-Vu9mEWz6nnSfo4ZJVAtGlNIej8poCKzz0rdZVFUFXOEYcaMJYMnNSYEwqL151u3iV5Mu4IWHtwxFesBB0YbE7Lz9FmU2pFaiPPBHp7kaDucKftnbEtl_vyHnIbgest_ao3Fra_p0l_HrOYXjpG_YcMzFOoRjS_TZIX_vRm_4qPothXwQV1FM0_5c90rOpi1PJ-4uwQthKmy_Of2xPLFDKPYMIStzrGeEqS7tV9iNornzZNYuGSPQqvfKDPk3EsqvgeMWRUQNBB1EeIfb6mAKiaF7qXs5Hx8KIIz3HzZU_Kvz710UZ9CQU3Klou3zeCZWRmV99TZ2pt_Dp1K3pgMmD-8bEKUAxZ-A1g4tlvfio6KlrqSbHE3vFHnDyrP0mf1-WJamNDncErem1bVkJLdUqfftZrwNbPRxg-suiE7FyOyqkJoDIG4E3VoMMRVfHEbjwDdjh8ZV6-8dZeCUjY7wx3wJ50S0D1gihW8Iyw3oC7av0-9IpxMYLtL7PQHrNxw5l8TWRH2LlO3rknTRBl5YgQHPLvXfVPMDm6o3N-mtILRrygrTrI0n8tYbGLoec",
  "createdAt": "2026-05-22T05:02:48.945Z"
}','Expired','2026-05-22T05:02:49.025Z');
COMMIT;
