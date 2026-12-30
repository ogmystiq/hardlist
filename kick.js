/* Kicklabbet: fjorton kickar som går att trycka på, höra och se.

   Ljuden är våra egna, byggda från grunden, inte samplingar och inte tagna ur
   någon låt. De ligger färdiga i /ljud/kick/, åtta slag per fil. Förut
   räknades de fram i webbläsaren, men de här tar för mycket kraft för en
   gammal telefon. En fil hämtas först när labbet syns eller vid ett tryck.

     <div data-kicklabb data-kickar="euphoric,raw,zaag"></div>

   Utan data-kickar visas alla. data-start väljer vilken som står framme.
   En ensam knapp går också bra: <button data-spela-kick="raw">.

   Inget låter förrän man trycker, och inget loopar: åtta slag och sedan
   tyst. Allt ligger i en funktion och bara window.hardlistKick blir globalt,
   eftersom rader.js och sidornas skript delar namnrymd. */
(function(){
  /* Byts en ljudfil: byt datumet här, så att ingen får det gamla ljudet med
     den nya vågen. */
  const LJUD = id => '/ljud/kick/' + id + '.mp3?v=2026-12-30b';
  const SLAG = 8;
  const antal = id => KICKAR[id].slag || SLAG;

  /* genre är färgen, bpm en vanlig takt för stilen och delar vad som syns i
     vågen, i andelar av slaget. Takten är aldrig en viss låts. vag är det
     andra slaget i filen, två tecken per stapel (upp och ner), så att vågen
     syns utan att ljudet behöver hämtas. Den görs ur ljudet, aldrig för hand.
     slag är hur många slag filen har när det inte är åtta. over är hur många
     slag vågen visar när det inte är ett: mikron har bara ett kickslag och
     sedan surret, så ett slag i taget hade visat fel sak. */
  const KICKAR = {
    euphoric: { namn: 'Euphoric', genre: 'hardstyle', bpm: 150, dans: 'hakken', delar: [[0, .31, 'Dunket'], [.36, .97, 'Svansen, i tonart']],
      text: 'Ett hårt tok, ett djupt dunk som faller i ton och sedan en tung svans som följer melodin.',
      vag: 'zzvcxadlRyhnkLtSgkUoOxvh0W1Vs0ZtBdmlwK3O1eUxL3A3qdvE1B4TMmAxA0O4iK0A3A4AbTAxA1A2HrxJ0A3A2AzWAxA5A8A7I1yA5A5A6A8AmhA3A5A9A9buuAyA0A4A8A4FArA6A7A8A6Xf3AxAvA1A7A2AGnA4A6A7A7AyuW0ArAtA7A7A4JAqA2A7A9A6A2qr3AzAsA0A8A8AphAvA3A6A9A-A-1C3AzA0A8A6A5AZcA3A2A-A6A7E03A2AwAzA5A6A_AfhA5AzA8A5A-I85A4A2A1A3A6A8AvZA5A5A9A5A5A0yi4A1AtA2A-A8AyDA0A3A7A7A8A7hz7A4ArA0A6A9A1AWnAxA9A4A_A-A54A3AvA1A3A7A7AzbAxA5A5A6A7A5pw5A2AtA2A8A8A3BAzA2A3A7A6A2Ez1A8A2AwA8A-A-AugAyA9A2A9A4A0ri6A5ApAxA2A5A7PAkA4AzA8A4A7P03A2AvAtA5A5A3AViA0AwA6A5A5A1yY3AuArA5A3A7AxUAtA5A4A6A6A3rtzA2AuAvA4A8A7AOmA2A2A9A5A2Au1K2A0AtA4A7A7AvXA1A2A5A4AxATAB' },
    reverse: { namn: 'Reverse bass', genre: 'hardstyle', bpm: 145, dans: 'reverse', delar: [[0, .46, 'Kicken'], [.5, 1, 'Basen, mellan slagen']],
      text: 'Kick på slaget. Mitt emellan slår basen till tvärt och ligger kvar tills nästa kick kapar den.',
      vag: 'xxyRZ2hY6nExzyjAU5gb3EKrK51AzMArD1sA5CDnA4va1AxHAwA4lnxA3ADnA0A1vH3A2APpAyA5bjwA0A1AFtA3A2GzrA1A2A0KAtA0AzAykUvAxA1A2QArAyA1A1ZhvAwAzA1AmMAkA2A2AyKvoAtAwA1AzAmTAuA0A3A0AzmHtAtAzA4A1AHmAtA0A2A1AtqFqArAzA1A1AXfAyAxA2A1AtebtAtAvAzA1AvLArAwA0A2AzAqlLvAuAzA0A4AlSAoAzA0A0AzEtmAuAuAxA2A1AgWArAwAyAzAtBVBAAAbD-A-A9A7A3FWOAuA7A9A7AyAeS27A_A_A9A5CWEAqA6A9A8AzAtE13A_A_A9A6AVAGmA6A9A9A0AuEzzV_A_A-A7AUANhA5A5A9A1AvExtn-A_A-A7A1ASaA5A5A8A3AwEfkv9A_A_A8A3ATSA4A5A8A4AxAhXs7A_A_A9A4ASIA2A4A8A5AyAqEq5A_A_A9A5ASAAzA4A8A6AyAuEo1Q_A_A-A6ARAIkA4A8A7AzAvElve-A_A-A7AgAOeA3A7A7A0AwEjnj9A_A_A8A1AORApAoAnAZAQAGABAAAAAAAA' },
    raw: { namn: 'Raw', genre: 'raw', bpm: 155, dans: 'hakken', delar: [[0, .25, 'Smällen'], [.29, .97, 'Basen, distad']],
      text: 'Först en hård smäll utan bas. Sedan kommer basen, distad tills den skär i stället för att sjunga.',
      vag: 'q527w1t34z2562785rt085454xw1783x4z20676554z035424632wz2jz572145223226625zz67-31yvy6375749567x6-t8475532x2230xv4595686832447779-38v8z9169v9o9z_p_q9206T7A3A1AwAlJAtAwAzA5A6A71s1I2A4A7A-A8AuzA7A0A2A5A8A-iz3AvR4A8A9A-A6Ap0A9A0A1A7A-A9Q14XzA0A5A9A9A8A7Kk6A4AzA3A6A8A7N66e2A0A6A8A-A9A4DqwA9A1A5A6A8A9A5wq8A1A6A7A9A9A-AwrA3A6A5A6A8A-A-S14B3D4D6A9A-A7A6PT7A2A3A5A8A-A-E35lzF0N5A8A8A-A6A3WZ5A5A0A6A7A8A8J40h1I0A6A8A-A9A4AovA4A0A4A6A8A9A6gz6A2A7C6A9A-A-A5Ei3A7AxA6A6A9A9A81v1E0A7A8A-A-A8A3TX4B2A2A6A9A9A-A8ye4AxA6A8A9A9A8A0QA5A1A1A6A8A-A7T13AxF0C5A8A-A8A4Al4A7A4A0A6A8A-A7h26GvE2A7A8A-A-A7Am2A7A0A5A7A9A-AuLXFA' },
    pvc: { namn: 'PVC', genre: 'raw', bpm: 160, dans: 'hakken', delar: [[0, .33, 'Röret'], [.37, 1, 'Basen']],
      text: 'Ett slag på ett plaströr: en enda ren ton, nästan utan bas. Sedan stängs den tvärt och basen tar över, med tonen svagt kvar.',
      vag: '34343333z11313z12302rx03zz21313rxunr0z3tzxwwprqnsqwuwuwspomjooussxr2k1jwjtnmxp3p3r0f3iuhngtyo3n3f3X3X3kzq13q2k3e3Q1U1fvpw1k2g3V2S3a3j3uytryczV1X3g3i3ivlhpYvZ2a3d3j3d2kvrk2l3l3h3gxYsXoiltj3f3W3U3X0c0mrvv1p3g1PwNCzA4A3A2AyAvAqyH7A6A5A1AyA0AoeA-A_A6A5A0A0A1bt_A_A_A4A1A2A2AroA5A_A_A6A1A3A4m5_A_A_A7A2A4A3A1EM_A_A_A7A1A6A9Ew_R_A_A-A2A1A_A5Kk-A_A_A_A6A8A_A_2x_A_A_A3A5A8A_AqyA_A_A_A6A1A6A_z7_A_A_A_A2A-A_A5SA_A_A_A7A2A7A_D__d_A_A_A2A6A_A_Aj_A_A_A_A4A-A_A_6r_A_A_A4A6A_A_Ag8A_A_A_A8A2A8H_-__F_A_A_A3A9A_A5SS_A_A_A8A3A_A_P__L_A_A_A2A7A_A_Xu_A_A_A_A3A-A_A_-v_A_A_A3A5A_A_Ap1A_A_A_A8A3A8A_p4_A_A_A_A6A_A8AyLBB' },
    uptempo: { namn: 'Bounce', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .23, 'Smällen'], [.26, .47, 'Basen'], [.51, 1, 'Studsen']],
      text: 'Kicken som studsar. En hård smäll, sedan bara ren bas, och så kommer det hårda tillbaka före nästa slag.',
      vag: 'mAn98agAd99lWAW91sSAV9AovYd2AhyenOAt1YmAns8chAf79mXAV7As7bV8Au9mbAf8-ekAl97WmAo57aiAk_7kYAV9Aq3oT9A2toaAc4vejAnqVZyAlsSfpATuAcvQlLMc0AtAuA2A4ApGAtA0A3A3A3A3A3A2A1UdzA2A3A3A3A3A3A2AxALlA1A2A3A3A3A3A3A2HowA2A3A3A3A3A3A2A0AYZA0A2A3A3A3A3A2A2AvoG1A2A2A2A2A2A2A1AkLAxA1A2A2A2A2A2A1AzeTyA2A3A3A0A4A3AzAoANrA2A4AxA6A5AwA0A6kazApA3A6A4AyA7AvAeAqLAwA6E4A7A6M5AlA7F50A1ZxA6A5AlP7A6MVAxAOrA6U6AuA7V5EdA7A6wF1duA6A6AiT6A6ASPxAimA6D4arA6A5VgAsA7tOzgbC3A7A3UsA7BgVdAvgAtD6XhA7A6XgAsA7rRyCVfvA6A4RqG7A6UPAyAErA6Y6A6A6XxAdA7B5xAxfuA7A5AgL6A6TPAxAUhA6Y6AsA6X4AbAxA7vHxfeA7A6AhGwA7BgVxAsbA7T6AkA6A6VfAtB7sPyeaDwA7AiFQA' },
    zaag: { namn: 'Zaag', genre: 'uptempo', bpm: 200, dans: 'reverse', delar: [[0, .24, 'Smällen'], [.27, .43, 'Basen'], [.47, 1, 'Sågen']],
      text: 'Uptempo med såg. Efter smällen får basen ett kort ögonblick, sedan maler sågen på tills nästa slag.',
      vag: 'dAf1-blAl96YmAk-Rd1Ab_AmvnUWA9ssUAX0tldAftydvAltVZzAmtAstdcTAzqqoAU1LqqOUzNwsEhtAtwdmqAq8ZkAjx8fdAbz0o8AU8A08rW8Az2lf7Pj7Ah0NbvAaUAukiRAVmdGxAnZkA0AuAmC2AqVAzA0A2A3A4A2A3A5A3sV1A4A5A3A2A5A4A3AyAAyA5A3A1A6A4A1A6A4enyA0A6A4A0A4A6A3AwAbqA3A6A3A4A6A4A3A7Q1vAxA7A5A3A3A7A4AyAhZA2A6A3A2A7A4A2A7e4yArA7A7A4AwA7A5AvAlJAtA7A5AvA7A6FtA8E6vT1GzA7A5AsA1A7A3AjAXmA1A7B3A5A8HsA8F6jd1FoS8A7ArJ1A7A4AsAecA0A7E3A0A8P5A8A8c2zGmT8A7A3QsA7A5ArAhMA0A7A3AqA8N5AuA8V5wFkRzA8A4SqA7A6AuAmAFrA6A3ArA8A6PpA8H6vQxFzA8A5DpR2A7A2AqAnmA6A3B0AyA8NqA8A7ky1ClM8A5DoN0A7A4AtAudA7A4F0ApA7K4A4A8g20A1S8A7A3ArA7A6AyAwOA6A4A1GpA7E5NxA8W4IA' },
    piep: { namn: 'Piep', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .24, 'Smällen'], [.27, .47, 'Basen'], [.51, 1, 'Pipet']],
      text: 'Nederländska för pip. Den är byggd som bounce, men det som studsar tillbaka är en ljus ton som piper.',
      vag: 'n1p-vyvs2q5j6d_L3Zzd3Qp3o4g3j4c6b5i724iujynjuyxmzi1i2i4h0j6b0lpurie7f8e7e6c5k3mz7tvcwk3M3o3j2k2kznvtpxnz6ye3fxc7f8i4l0qwus0o8g1H2e0IzMw2oqospsroqfsa4FwAxA1AvASTAxA2A4A4A4A4A4A2AmfE0A3A4A4A4A4A4AzAdKArA3A4A4A4A3A4A2ArYLyA4A5A5A5A4A4A3AhLHrA4A4A4A4A3A4A2AsUR1A3A5A5A5A4A4A5AoMPiAuA4A3A4A3A3A2AvBceA2A2A3A5A4A3A6AuEbfAvA4A4A2A2A3A2A2GsiZzA2A2A3A3A4A4B7OrjjwG4A5A3A2A3A3A1KrmbzJ4C3E2I3H8H5M5YslnxN3J3H3A1A2A4A0EzdeqL7H8G1L5K8Q5T5RvYqmSzO1I3F5A1A4E1BzPgnR2C8F9M6N7N7U6Z3eeklzN2P3J4O6A2F4G2Z0qf3L7F9H6I6Q8O5X1eymgxc4R3O3M5A3H2A2azqi3Q7D9I7O4L7X4Q2dwshiW5Q3K2K3N4B0D2DueipP1N2U6A5R2a5W2evYhrYxW4R5F2M3D5A1Bg' },
    mikro: { namn: 'Mikro', genre: 'uptempo', bpm: 200, over: 4, dans: 'hakken', delar: [[0, .1, 'Kicken'], [.15, 1, 'Surret, över fyra slag']],
      text: 'Ett enda kickslag, och sedan ett surr som ligger kvar i flera slag och sväller, som en mikro som går.',
      vag: '878-766848k87Ay8P67m5Ok6K-w57A7dA8G8tm4A7LX5A8T9zO5A4cM5A8h-zI4A1nJ4A5h8rL3A1nR1A4a7qI2AzjX0A4U_qK2A0OG1A4R9qU3A0AZ2A5U7qg4A1Ah2A7Q8qo5A3Aa3A7F9qy6A5Ai0A8G9q26A5Am1A7F9r66A6Ao2A8C8s86A6Av2A7A8s75A6Ay2A6A8s62A5AxwA5A9r8zA4A10H6A7i8tA3A1kR6A8g8sG3A2bD6A8Z9rK3A3aQ6A7O-sL4A3ZO6A6N_sV5A3BQ6A7M9tT6A3AT5A8N9vj6A4AU0A9I-wn6A6AT2A7E-vv6A6AY4A8F7qv6A6Ah4A8G8s63A6Aj1A7F_p91A5Ar4A5A6q7wA4AytA4A5q-uA4A1tA5A5q7tA4A4sA5A6d8tA5A4jD5A7Q9tJ6A4dG6A8R6uM6A6bO5A8U7wM8A5QR7A7Q7vR7A7AQ6A7L9wn6A8AU7A7M9vp6A8AR6A8K7uo6A7AS6A7J6uv3A6Ae6A8J7vs1A7Aj7A6I7w9xA6AkuA7D7w9vA7AsrA6A4w8vA7AzqA7A5v7wA7AzlA6A6r7wA6A2gA6A8d6xA7A5a' },
    slowtempo: { namn: 'Slowtempo', genre: 'uptempo', bpm: 100, dans: 'hakken', delar: [[0, .24, 'Tonen'], [.27, .47, 'Basen'], [.5, 1, 'Båda ihop']],
      text: 'Bounce i halva farten. Smällen är en lång ton som spelar melodin, och den kommer tillbaka ovanpå basen.',
      vag: 'R4lvt2lxxb0mt0zu40dy7074Oylw03lz5jx2yp0i13hzwsl0Vzyw1zky3cyuxkzY5qz_2xRzi1z0z0wyyftz3wwjqpuwkvX0wzxydy4o0rwzzS0zqzsio4Tzx056Xxumyqul0Tyxuu0rylwdwAsAvAvVAvAxAxAwAxFuyAwAxAxAvAxLAtAyAxAxAxAtxKwAyAyAwAxAFsAyAyAxAyAwxbwAyAxAwAwARqAyAwAyAyAwtcxAxAwAxAwAVnAxAwAxAxAxrnxAxAwAxAwApiAwAxAxAvAxhqxAxAwAxAwAsdAuAxAxAtAxTnyAyAxAyAyAxcApGyAyJxNyAkzBsGyGzAyCyeFlJyAyNxAyXnzRqJyAyHwCwfIkAyIyOxAycvylwKxAxLxKwKGkCyEwMxAyXvxgxLxAuPxIwJKjGyGwIxAxOwlgyOxAvKxDwAjhHyIxAyIqNxihyKxAwDzAyHqmPyNxAzMpOxQgyCyHxFyAyIvfJqFyAyTvSyFgzDzJyGxAuKvgHnAxAyUwCyckzKyJyGxAvIwfIlAyDoIxAybtyfuLyHxAwExdKlAyGpGxAySuxcwOxRxFwHyJNtByMvAyJxGv' },
    krach: { namn: 'Krach', genre: 'uptempo', bpm: 150, dans: 'reverse', delar: [[0, .24, 'Smällen'], [.27, .43, 'Basen'], [.47, 1, 'Oväsendet']],
      text: 'Tyska för oväsen. En grusig smäll, ett ögonblick ren bas och sedan en vägg av dist ända till nästa slag.',
      vag: 'qJx3xt2226wPz7shk0uyiayyey69p2zNtpvh44zixIylzWp1OxfYYy1tcwWurapqzhsejd2ES3zvep6z61u023ecu10uxkz21lxwueyz3_pZ08H0xcpzfuitPs1vUy3L4jvhxSAi0vQi2q4NoWzfmCvAzADtAtAvAvAvAuAvfruAtAvAuAvAuAvAhvAvAvAtAuAuAvAutHvAuAvAuAuAuAtjAvAuAvAuAvAtAvtdtAuAvAuAtAtAvDAtAtAvAvAuAtAujruAvAuAtAvAuAvAfwAvAvAsAvAwAwAsvAvAuAuAwAvAuAntSwAvAxAwAvFsAwvWrDvDwAuArArAvUCsAvAvFwEwGqGvknqFsAsAvAuAvAvAPvAwAuEwBvIuDvWqvAuCvAsAvAuArAktApAvVvFvAwFqAvtUpHuAtCqAqArAuWAvBvApBwAwFqGvshtEvHuAqAqAvAvAHpAvBwGxDrHuEpcpsGvAqCvAuAvAvRkvCuBqJvIvAvIuAvudpAuApAvAvKvSweDrCwAuFvGvEvGwreoGwAuAvCqArAwOFoAuAvGwGvCxGufnpIvAuFpAwAqAvAnlVvCvFvIuHwAqApVH' },
    hardcore: { namn: 'Hardcore', genre: 'hardcore', bpm: 175, dans: 'hakken', delar: [[0, .29, 'Smällen'], [.33, .97, 'Basen, spräckt']],
      text: 'Kommer ur gabbern. En smutsig ton smäller, sedan slår basen till och ligger kvar, spräckt, ända till nästa slag.',
      vag: '________________________________________________________________________________________________________________________________________________________________________________A_A_____3______A_A_A__A_A_A_A_A______J_A_A_A_A____A_A_A_A_A_A_A______M_A_A_A_A_A______A_A_A_A_A_A________J_A_A_A_A_A_A____A_A_A_A_A_A_A______A_d_A_A_A_A_A______A_A_A_A_A_A_A______A_A_A_A_A_A_A______D_A_A_A_A_A_A______A_A_A_A_A_A_A___hf_A_A_A_A_A_A_A______e_A_A_A_A_A_A___-A_A_A_A_A_A_A_A______B_A_A_A_A_A_A____A_A_A_A_A_A_A________A_A_A_A_A_A_A____A_A_A_A_A_A_A________v_A_A_A_A_A_A____A_A_A_A_A_A_A________A_A_A_A_A_A_A__mG' },
    terror: { namn: 'Terror', genre: 'hardcore', bpm: 215, dans: 'reverse', delar: [[0, .45, 'Tonen faller'], [.49, 1, 'Studsen']],
      text: 'Hardcore, snabbare och hårdare spräckt. Kicken faller i ton och studsar en gång till innan nästa slag.',
      vag: '_5L__P_________________A_b-________-_-_1__T_U_A__9_A_A__A_A____A_A_A__A_A_A____A_A_g__A_A_A____A_A_A_V__A_A_A____A_A_A_A_r__A_A_A_A____A_A_A_A_x__A_A_A_A_A__8_A_A_A_A_A_t__A_A_A_A_A____A_A_A_A_A_A_e__D_A_A_A_A_A____A_A_A_A_A_A_K_y__A_A_A_A_A_A_l__B_A_A_A_A_A_A_A_8__A_A_A_A_A_A_A_v__A_A_A_A_A_A_W__A_A_A____A_A_A_A__D_A_A_A____A_A_A_A__A_A_A_A_b__A_A_A_A_A_p__S_A_A_A_A__A_A_A_A_A_A_X__I_A_A_A_A_I__e_A_A_A_A_A_A_l__A_A_A_A_A_A_I__A_A_A_A_A_A_A_F_e__A_A_A_A_A_A_A_i__A_A_A_A_A_A_A_A_g_BS_A_A_A_A_A_A_A_A____A_A_A_A_A_A_A_A_m_P__A_A_A_A_A_A_A_A_W__A_A_A_A_A_A_A_A_A_Y_b__A_A_A_A_A_A_A_A_A_-__A_A_A-AcA' },
    speedcore: { namn: 'Speedcore', genre: 'hardcore', bpm: 400, slag: 16, dans: 'hakken', delar: [[0, .2, 'Smällen'], [.25, 1, 'Basen faller']],
      text: 'Den här går i 400 slag i minuten. Kicken hinner bara smälla och falla i ton innan nästa slår till.',
      vag: 'j__77l45A_b_99_yA_A_K_A____t_u_A_Aq_A_g_8____9_AU9A_A_A_Q_C_T_5__8_k_It_A_A_A_A_H_A_E_3_99_u_y_MiaA-A_A_A_A_A_A_A_A_uX_j_A_A_A8PfJdjT0A-A_A_A_A_Is2A_B_A_A_A_A9PUWA_A_A_A_A_A_QrSV_A_A_A_A_A_D7CwulyA_A_A_A_A_A_F-kT6d-A_A_A_A_A_A-AtHUuA5A_A_A_A_A_A_H9intY7A_A_A_A_A_A_A_ArJU7J6A_A_A_A_A_A_A-C5Jhgh-A_A_A_A_A_A_W_A-AzYliN9A7A_A_A_A_A_A_A_DuZyna9M7A_A_A_A_A_A_A_A8AeYmhN4A_A_A_A_A_A_A_A_A_F6ZjmGyR_C_A_A_A_A_A_A_A-A5gcOV1U2A_A_A_A_A_A_A_A_A_E6k8pitZ_A_A_A_A_A_A_A_A_A6A6TjWWhN0A_A_A_A_A_A_A_A_A_A_A4unqM5a-A_A_A_A_A_A_A_A_A9K1FjXfwAoA9A_A_A_A_A_A_A_A9A_CrLzjUxZ_F_A_A_A_A_A_A_A_A-A-AzMqiknA8A_A_A_A_A0AfAH' },
    frenchcore: { namn: 'Frenchcore', genre: 'frenchcore', bpm: 200, dans: 'reverse', delar: [[0, .41, 'Kicken'], [.45, .98, 'Basen, som en kick till']],
      text: 'Kick på slaget och en distad bas mitt emellan, lika hård som kicken. Det rullar i stället för att stampa.',
      vag: '__-_-_--899888777866665555144343333222221my1100000zzrzzNAyyVyfAyxuxAAxcwwAwvAvvvvAusAvAuuruAutAtItpdtAsAssAsAsArrQrArApANqAqAqAmqVqAqApApQApApApApmppAoAoAoAnKXQAoAnAnAnAnjPkAnAnAnAnAnAJmAlAmAmAmAmAmjedAmBmAlAlAlAlJYIZXAlAlAlAlAlAlAlkVlAkAkAkAkAjAgIQGVAKEaAjARAfAVAWbUAU6M5g6A5A5AfA0tW1UxV5A7P6g5A3AuAkAUkTAV5A5p6A5A5ATAvWpeVYV5U7P8l5A6AzAgAW1UAU5A5d6A5A6AVA0AszUAT5V6A8t5A5ATAxAUYV0UzE5W6d8A5A6A1A2IWAU5U5A7x5A5AUAvA2AVzUAU5j6O6A5A5AoA3EUoU4W5O5W8A6A0A0A0AVzTAV6A5Q7A5A5AUAuAVcVAU5U6E6E5A5AWA4AUVURV4A5m6A6A5ApAlAeXVAT5U5A735A5ATA2AV5UxVGU7A6r6A5A5A1AyiUAT5U5A6X8R6AqAuAdAUmUAV5A5A8A5A6AVAxQWWU2V4TcA' }
  };

  /* ---------- Ljudet ---------- */

  /* Filerna som hämtats, som de kom. Går en hämtning fel glöms den, så att
     nästa tryck försöker igen. */
  const filer = {}, avkodade = {};
  function hamta(id){
    if (!filer[id]) filer[id] = fetch(LJUD(id)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    filer[id].catch(() => { delete filer[id]; });
    return filer[id];
  }
  /* Den gamla formen med funktioner fungerar även i äldre Safari. */
  const avkoda = (c, id) => avkodade[id] || (avkodade[id] = hamta(id)
    .then(a => new Promise((ja, nej) => c.decodeAudioData(a.slice(0), ja, nej)))
    .then(buf => {
      /* En mp3 börjar med en kort tystnad som är olika lång i olika
         webbläsare. Första slaget är hårt, så det går att hitta. */
      const d = buf.getChannelData(0); let topp = 0, i = 0;
      for (let j = 0; j < d.length; j++) topp = Math.max(topp, Math.abs(d[j]));
      while (i < d.length && Math.abs(d[i]) < topp * .12) i++;
      return { buf, fran: i / buf.sampleRate, b: 60 / KICKAR[id].bpm };
    })
    .catch(fel => { delete avkodade[id]; throw fel; }));

  /* Ett enda slag, för den som bygger en egen takt av det, som /dansa/. Det
     andra slaget, samma som vågen visar. */
  function slag(c, id){
    return avkoda(c, id).then(g => {
      const n = Math.floor(g.b * g.buf.sampleRate), a = Math.round((g.fran + g.b) * g.buf.sampleRate);
      const ut = c.createBuffer(g.buf.numberOfChannels, n, g.buf.sampleRate);
      for (let k = 0; k < g.buf.numberOfChannels; k++){
        const fran = g.buf.getChannelData(k), till = ut.getChannelData(k);
        for (let i = 0; i < n; i++) till[i] = (fran[a + i] || 0) * Math.min(1, (n - i) / 600);
      }
      return ut;
    });
  }

  /* Kicken som står framme hämtas när labbet närmar sig skärmen, så att den
     spelar direkt vid ett tryck. Aldrig för den som sparar på surfen. */
  const spar = () => !!(navigator.connection && navigator.connection.saveData);
  const forbered = id => { if (!spar()) hamta(id).catch(() => {}); };
  function narDenSyns(e, f){
    if (!('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)){ o.disconnect(); f(); } }, { rootMargin: '300px 0px' });
    o.observe(e);
  }

  /* av är labbet eller knappen som startade ljudet, så att bara den visar
     Stoppa. Alla andra får veta när något ändras. */
  let ctx = null, kalla = null, styrka = null, startad = 0, spelar = null, fel = null;
  const lyssnare = [];
  const meddela = () => lyssnare.forEach(f => f());
  function tysta(){
    if (kalla){ const k = kalla; kalla = null; k.onended = null; try { k.stop(); } catch(e){} }
    if (spelar){ spelar = null; meddela(); }
  }
  /* Ljudet måste väckas direkt i trycket, annars vägrar telefonen spela.
     Själva kicken får komma en stund senare, när filen är hämtad. */
  function spela(id, av){
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return false;
    tysta();
    if (!ctx){
      ctx = new A(); styrka = ctx.createGain(); styrka.gain.value = .7; styrka.connect(ctx.destination);
      const tyst = ctx.createBufferSource(); tyst.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); tyst.connect(ctx.destination); tyst.start(0);
    }
    const vaken = ctx.state === 'running' ? null : ctx.resume(), min = spelar = { id, av };
    fel = null; startad = Infinity;
    Promise.all([avkoda(ctx, id), vaken]).then(([g]) => {
      if (spelar !== min) return;
      kalla = ctx.createBufferSource();
      kalla.buffer = g.buf;
      kalla.connect(styrka);
      startad = ctx.currentTime + .03;
      kalla.start(startad, g.fran, g.b * antal(id));
      kalla.onended = () => { kalla = null; spelar = null; meddela(); };
    }, () => { if (spelar === min){ spelar = null; fel = av; meddela(); } });
    meddela();
    return true;
  }

  /* ---------- Vågen ---------- */

  const TECKEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  /* Ett slag, uppritat som det ser ut i ett ljudprogram. */
  function vag(c, v, fram, farg, dov){
    const b = c.canvas.width, h = c.canvas.height, s = b / c.canvas.clientWidth || 1, mitt = h / 2, n = v.length / 2;
    const steg = Math.max(2, Math.round(3 * s)), lucka = Math.max(1, Math.round(1 * s));
    c.clearRect(0, 0, b, h);
    for (let x = 0; x < b; x += steg + lucka){
      const a = Math.floor(x / b * n), e = Math.min(n, Math.max(a + 1, Math.ceil((x + steg) / b * n)));
      let hi = 0, lo = 0;
      for (let i = a; i < e; i++){ hi = Math.max(hi, TECKEN.indexOf(v[i * 2])); lo = Math.max(lo, TECKEN.indexOf(v[i * 2 + 1])); }
      const y0 = mitt - hi / 63 * mitt * .96, y1 = mitt + lo / 63 * mitt * .96;
      c.fillStyle = fram == null || x / b <= fram ? farg : dov;
      c.fillRect(x, y0, steg, Math.max(2 * s, y1 - y0));
    }
  }

  /* ---------- Labbet ---------- */

  const RO = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } })();
  const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  const STOPP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h12v14H6z"/></svg>';
  const FEL = 'Ljudet gick inte att hämta. Kolla nätet och tryck igen.';
  let nr = 0;

  /* Över 200 slag i minuten fylls vågen på två slag i stället för ett, och
     över 360 på fyra, annars blinkar den mer än tre gånger i sekunden. */
  const varv = o => o.over || (o.bpm > 360 ? 4 : o.bpm > 200 ? 2 : 1);

  /* Uptempo är en genre och bounce, zaag och piep är kickar i den. Det gick
     inte att se när alla knappar stod i en enda hög, så i ett labb med många
     genrer står varje kick på sin genres rad, och pricken står vid genren. */
  const GENRER = { hardstyle: 'Hardstyle', raw: 'Raw', uptempo: 'Uptempo', hardcore: 'Hardcore', frenchcore: 'Frenchcore' };
  const chip = k => '<button class="chip g-' + KICKAR[k].genre + '" type="button" data-kick="' + k + '" aria-pressed="false"><span class="prick"></span>' + KICKAR[k].namn + '</button>';
  function valet(val){
    const genrer = Object.keys(GENRER).filter(g => val.some(k => KICKAR[k].genre === g));
    if (genrer.length < 2 || val.length < 7) return '<div class="labb-val" role="group" aria-label="Välj kick">' + val.map(chip).join('') + '</div>';
    return '<div class="labb-genrer">' + genrer.map(g =>
      '<b class="g-' + g + '"><span class="prick"></span>' + GENRER[g] + '</b><div class="labb-val" role="group" aria-label="Kickar i ' + GENRER[g].toLowerCase() + '">' + val.filter(k => KICKAR[k].genre === g).map(chip).join('') + '</div>').join('') + '</div>';
  }

  function labb(rot){
    const val = (rot.dataset.kickar || Object.keys(KICKAR).join(',')).split(',').filter(k => KICKAR[k]);
    let nu = KICKAR[rot.dataset.start] ? rot.dataset.start : val[0], ram = 0;
    const id = 'kl' + (++nr);
    rot.classList.add('labb');
    rot.innerHTML =
      valet(val) +
      '<div class="labb-scen">' +
        '<canvas class="dans labb-dans" aria-hidden="true" data-dans="hakken" data-klader="A" data-hojd="1.13"></canvas>' +
        '<div class="labb-vag"><canvas aria-hidden="true"></canvas><div class="labb-delar" aria-hidden="true"></div></div>' +
      '</div>' +
      '<div class="labb-fot">' +
        '<button class="knapp labb-spela" type="button" aria-describedby="' + id + '"></button>' +
        '<p class="labb-text" id="' + id + '" aria-live="polite"></p>' +
      '</div>';
    const $ = q => rot.querySelector(q), tavla = $('.labb-vag canvas'), c = tavla.getContext('2d'), knapp = $('.labb-spela'), dans = $('.labb-dans');

    const later = () => !!spelar && spelar.av === rot;
    const farg = n => getComputedStyle(rot).getPropertyValue(n).trim();
    function rita(fram){
      const s = Math.min(2, devicePixelRatio || 1), b = Math.round(tavla.clientWidth * s), h = Math.round(tavla.clientHeight * s);
      if (!b || !h) return;
      if (tavla.width !== b || tavla.height !== h){ tavla.width = b; tavla.height = h; }
      vag(c, KICKAR[nu].vag, fram, farg('--g'), farg('--dis'));
    }
    function knappen(){
      const pa = later();
      knapp.innerHTML = (pa ? STOPP : IKON) + (pa ? 'Stoppa' : 'Hör kicken');
      rot.classList.toggle('later', pa);
    }
    function texten(){
      const o = KICKAR[nu], t = '<b>' + o.namn + '</b> ' + (fel === rot ? FEL : o.text), e = $('.labb-text');
      if (e.dataset.nu !== t){ e.dataset.nu = t; e.innerHTML = t; }
    }
    /* Ett namn kan vara bredare än sin del av vågen. Når det utanför kanten
       flyttas det in, annars kapas det av skärmen på mobil. */
    function delarna(){
      const bredd = tavla.clientWidth;
      if (bredd) rot.querySelectorAll('.labb-delar span').forEach(s => {
        const t = s.firstChild;
        t.style.marginLeft = Math.min(0, bredd - s.offsetLeft - t.offsetWidth) + 'px';
      });
    }
    function visa(k){
      nu = k;
      const o = KICKAR[k];
      rot.style.setProperty('--g', 'var(--' + o.genre + ')');
      rot.style.setProperty('--takt', (60 * varv(o) / o.bpm).toFixed(3) + 's');
      rot.querySelectorAll('[data-kick]').forEach(e => e.setAttribute('aria-pressed', String(e.dataset.kick === k)));
      texten();
      /* På mobil står det andra namnet en rad ner. Det tredje står på första
         raden igen, annars går det ihop med det andra på en smal skärm. */
      $('.labb-delar').innerHTML = o.delar.map(([a, e, n], i) => '<span style="left:' + a * 100 + '%;width:' + (e - a) * 100 + '%' + (i === 2 ? ';line-height:1' : '') + '"><i>' + n + '</i></span>').join('');
      delarna();
      if (window.hardlistDans) window.hardlistDans.byt(dans, { dans: o.dans, genre: o.genre, bpm: o.bpm });
      rita();
      knappen();
    }
    /* Vågen fylls i takt med ljudet. */
    function folj(){
      ram = 0;
      if (!later()) return rita();
      const t = (ctx.currentTime - startad) * KICKAR[nu].bpm / 60 / varv(KICKAR[nu]);
      rita(RO || !(t >= 0) ? null : t % 1);
      ram = requestAnimationFrame(folj);
    }
    function pa(k){
      if (k !== nu) visa(k);
      if (spela(nu, rot) && !ram) folj();
      /* Den som provat en vill oftast höra nästa också. */
      hamta(k).then(() => val.forEach(forbered), () => {});
    }
    rot.addEventListener('click', e => {
      const b = e.target.closest('[data-kick]');
      if (b) return pa(b.dataset.kick);
      if (e.target.closest('.labb-spela')){
        if (later()) tysta(); else pa(nu);
      }
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => { rita(); delarna(); }).observe(tavla);
    if (window.hardlistDans) window.hardlistDans.satt(rot);
    lyssnare.push(() => { knappen(); texten(); if (!later()) rita(); });
    visa(nu);
    narDenSyns(rot, () => forbered(nu));
  }

  /* De ensamma knapparna. */
  function ensam(b){
    const text = b.textContent;
    const visa = () => { const pa = !!spelar && spelar.av === b; b.innerHTML = (pa ? STOPP : IKON) + (pa ? 'Stoppa' : fel === b ? 'Försök igen' : text); };
    b.addEventListener('click', () => { if (spelar && spelar.av === b) tysta(); else spela(b.dataset.spelaKick, b); });
    ['pointerenter', 'focus'].forEach(h => b.addEventListener(h, () => forbered(b.dataset.spelaKick), { once: true }));
    lyssnare.push(visa);
    visa();
  }

  /* Stannar när man lämnar fliken, så att inget låter i bakgrunden. */
  if (typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('visibilitychange', () => { if (document.hidden) tysta(); });
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelectorAll('[data-kicklabb]').forEach(labb);
      document.querySelectorAll('[data-spela-kick]').forEach(ensam);
    });
  }
  window.hardlistKick = { KICKAR, hamta, slag };
})();
