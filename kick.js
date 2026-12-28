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
  const LJUD = id => '/ljud/kick/' + id + '.mp3?v=2026-12-28';
  const SLAG = 8;

  /* genre är färgen, bpm en vanlig takt för stilen och delar vad som syns i
     vågen, i andelar av slaget. Takten är aldrig en viss låts. vag är det
     andra slaget i filen, två tecken per stapel (upp och ner), så att vågen
     syns utan att ljudet behöver hämtas. Den görs ur ljudet, aldrig för hand. */
  const KICKAR = {
    euphoric: { namn: 'Euphoric', genre: 'hardstyle', bpm: 150, dans: 'hakken', delar: [[0, .31, 'Dunket'], [.36, .97, 'Svansen, i tonart']],
      text: 'Ett kort klick, ett djupt dunk som faller i ton och sedan en rund svans som följer melodin.',
      vag: '__9-69394w438O99jz87L8j39mI8qr9RC4o99LOoB8fT9Akga9Xj8AuRY9H6yktA2Np9N5sd6E8Im6A7A6wl7AxAhGA4A6bs6E6AtAjCM2A1AuZLxAwAyArCA3A4AyAhqA3A1AvAYJAyA3A6Aubf5AyA5AmAgNAsA2A8A5L0tAsA7A7AoATTAgAtA8A2AwfNlApA8AvAaFRUAiAtA8A5AZVEiAjA8AyAiENMAeAmA8A8A7LafApA8A9A6AfLUTAmAzA9A8A7KfpA1A8A9A4AlCHbAqAvA9A9A8AqmA1A6A9A6AvAQUAoAtA4A8A8AycLyA1A9A7A2AbQGcAtAxA8A8AzMZqA0A8A8A7AqAPWAnAsA6A8A9AudIzA0A9A7A2AcABfAoAvA8A8A4IblA1A5A8A7AwAWYEiAsA1A8A8A3VTvA0A8A7A4AnAWXAnAsA7A8A7AofE0AyA8A6AzAYJAeArA0A7A8A1MarA0A7A8A5AqANUAmAtA1A8A8AwcPwA0A7A6A4AjDFVAoAwA7A8A7BnjEzA1A7A5AwAYIAjAsA1A8A8A0RbrAzA7A8A5AtAJSAnAtA3A9A8AmTJZAXAMAFA' },
    reverse: { namn: 'Reverse bass', genre: 'hardstyle', bpm: 145, dans: 'reverse', delar: [[0, .4, 'Kicken'], [.48, 1, 'Basen, mellan slagen']],
      text: 'Kick på slaget, bas mellan slagen. Basen växer in i nästa kick och suger en framåt.',
      vag: '9_8-7979z7z81evzoyxAM4iwuAN1ZzvAjrA0kgsAhuA5oguAjcA1G0rArAgmA0AypSqAnANvA1AunUqAoAgPAyA0AtfSqApAjATcAxAzAtRcnAqApAjASUAuAzAwApVTnAqApAkAaAIaAtAvAtAnAaYBfAfAdAXASAKGATAWAWATAPAKDDGAGAFADACABBACACACACACACACACACACACACACACACACACACACACACACACACACABACACABABABACACACABABABACACABABABACACADADACACABBCFCHAGAFAFACFANAOANAIADEAFEOERARAKAKAIFAPAUASAMAEEBHGQGWAWANAOAMEALAYAXARAFEBJGRHbAbAQARAQDANAcAcAWAHECKFOJfAfATAVAUAAOAgAgAbALEDMAGMiAjAWAYAYAEOAjAjAfAPDEMANOlEmAZAcAcASNAlAnAjAUCFLAORnJpAbAfAfAYLAmApAnAbAHLAOUoNsAkAiAiAdIAWAsAqAhAJKBPZoSuAuAlAlAhEAXAuAtAmAMICQenYwAwAnAoAlBAYAxAwAqAPGEQjAfABABABABABABABABABAB' },
    raw: { namn: 'Raw', genre: 'raw', bpm: 155, dans: 'hakken', delar: [[0, .25, 'Smällen'], [.29, .97, 'Basen, distad']],
      text: 'Först en hård smäll utan bas. Sedan kommer basen, distad tills den skär i stället för att sjunga.',
      vag: 'q527w1t34z2562785rt085454xw1783x4z20676554z035424632wz2jz572145223226625zz67-31yvy6375749567x6-t8475532x2230xv4595686832447779-38v8z9169v9o9z_p_q9206T7A3A1AwAlJAtAwAzA5A6A71s1I2A4A7A-A8AuzA7A0A2A5A8A-iz3AvR4A8A9A-A6Ap0A9A0A1A7A-A9Q14XzA0A5A9A9A8A7Kk6A4AzA3A6A8A7N66e2A0A6A8A-A9A4DqwA9A1A5A6A8A9A5wq8A1A6A7A9A9A-AwrA3A6A5A6A8A-A-S14B3D4D6A9A-A7A6PT7A2A3A5A8A-A-E35lzF0N5A8A8A-A6A3WZ5A5A0A6A7A8A8J40h1I0A6A8A-A9A4AovA4A0A4A6A8A9A6gz6A2A7C6A9A-A-A5Ei3A7AxA6A6A9A9A81v1E0A7A8A-A-A8A3TX4B2A2A6A9A9A-A8ye4AxA6A8A9A9A8A0QA5A1A1A6A8A-A7T13AxF0C5A8A-A8A4Al4A7A4A0A6A8A-A7h26GvE2A7A8A-A-A7Am2A7A0A5A7A9A-AuLXFA' },
    pvc: { namn: 'PVC', genre: 'raw', bpm: 160, dans: 'hakken', delar: [[0, .36, 'Röret'], [.4, 1, 'Basen']],
      text: 'Ett slag på ett plaströr, helt utan bas. Sedan stängs det tvärt och bara basen är kvar.',
      vag: '897-8958679666674x03231106032xy3233zx2t33z31t4zz13102422z4032yy2x40w13x520z100120z0402xzxyxzy1z2w1yzz0w200z00101zyw401yzx1wzy014y1211zy100yyz5w0xyw222zz02wzyz0x0103z221w1xzz41210yzu00wwzu0x202u2y1v2vywzu111vyqugoLVBEAAAAAJAWAhbf1A6A7A4Ar1A6A7A6A7a05A5A7A6A5ArTA0A4A6A7A7A4K27R9A6A7A7A9A4ApWA2A6A7A7A7A7A3Xv2P8A9A9A6A6A7A2GbtA5A7A8A7A7A6A7jm7E7A-A-A6A8A7A6NlwA4A8A7A7A7A5A7Yx2h7A9A9A9A8A7A5AfnA1A6A8A8A7A7A4Xz0Z7G8A-A-A7A-A5AziAyA4A6A8A9A7A7I7yf5d8A_A-A-A-A7F4DMxA4A5A9A8A7A5Q5jw6g-c-A-A9A8A8A6Gk0E5A7A9A9A6A6A6V54Z7A9A-I9A9A9A6MxtX2A6A8A9A8A7A7Y1029S-A-A9A9A8A8A3jQ2A6A7A9A8A9A8W4427R-A-A-A_G9ArAVCDC' },
    uptempo: { namn: 'Vanlig uptempo', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .23, 'Smällen'], [.26, .47, 'Basen'], [.51, 1, 'Studsen']],
      text: 'En hård smäll, sedan bara ren bas, och så studsar det hårda tillbaka före nästa slag. Producenterna kallar den bounce.',
      vag: 'mAn98agAd99lWAW91sSAV9AovYd2AhyenOAt1YmAns8chAf79mXAV7As7bV8Au9mbAf8-ekAl97WmAo57aiAk_7kYAV9Aq3oT9A2toaAc4vejAnqVZyAlsSfpATuAcvQlLMc0AtAuA2A4ApGAtA0A3A3A3A3A3A2A1UdzA2A3A3A3A3A3A2AxALlA1A2A3A3A3A3A3A2HowA2A3A3A3A3A3A2A0AYZA0A2A3A3A3A3A2A2AvoG1A2A2A2A2A2A2A1AkLAxA1A2A2A2A2A2A1AzeTyA2A3A3A0A4A3AzAoANrA2A4AxA6A5AwA0A6kazApA3A6A4AyA7AvAeAqLAwA6E4A7A6M5AlA7F50A1ZxA6A5AlP7A6MVAxAOrA6U6AuA7V5EdA7A6wF1duA6A6AiT6A6ASPxAimA6D4arA6A5VgAsA7tOzgbC3A7A3UsA7BgVdAvgAtD6XhA7A6XgAsA7rRyCVfvA6A4RqG7A6UPAyAErA6Y6A6A6XxAdA7B5xAxfuA7A5AgL6A6TPAxAUhA6Y6AsA6X4AbAxA7vHxfeA7A6AhGwA7BgVxAsbA7T6AkA6A6VfAtB7sPyeaDwA7AiFQA' },
    zaag: { namn: 'Zaag', genre: 'uptempo', bpm: 200, dans: 'reverse', delar: [[0, .24, 'Smällen'], [.27, .43, 'Basen'], [.47, 1, 'Sågen']],
      text: 'Uptempo med såg. Efter smällen får basen ett kort ögonblick, sedan maler sågen på tills nästa slag.',
      vag: 'dAf1-blAl96YmAk-Rd1Ab_AmvnUWA9ssUAX0tldAftydvAltVZzAmtAstdcTAzqqoAU1LqqOUzNwsEhtAtwdmqAq8ZkAjx8fdAbz0o8AU8A08rW8Az2lf7Pj7Ah0NbvAaUAukiRAVmdGxAnZkA0AuAmC2AqVAzA0A2A3A4A2A3A5A3sV1A4A5A3A2A5A4A3AyAAyA5A3A1A6A4A1A6A4enyA0A6A4A0A4A6A3AwAbqA3A6A3A4A6A4A3A7Q1vAxA7A5A3A3A7A4AyAhZA2A6A3A2A7A4A2A7e4yArA7A7A4AwA7A5AvAlJAtA7A5AvA7A6FtA8E6vT1GzA7A5AsA1A7A3AjAXmA1A7B3A5A8HsA8F6jd1FoS8A7ArJ1A7A4AsAecA0A7E3A0A8P5A8A8c2zGmT8A7A3QsA7A5ArAhMA0A7A3AqA8N5AuA8V5wFkRzA8A4SqA7A6AuAmAFrA6A3ArA8A6PpA8H6vQxFzA8A5DpR2A7A2AqAnmA6A3B0AyA8NqA8A7ky1ClM8A5DoN0A7A4AtAudA7A4F0ApA7K4A4A8g20A1S8A7A3ArA7A6AyAwOA6A4A1GpA7E5NxA8W4IA' },
    piep: { namn: 'Piep', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .24, 'Smällen'], [.27, .47, 'Basen'], [.51, 1, 'Pipet']],
      text: 'Nederländska för pip. Den är byggd som den vanliga, men det som studsar tillbaka är en ljus ton som piper.',
      vag: 'n1p-vyvs2q5j6d_L3Zzd3Qp3o4g3j4c6b5i724iujynjuyxmzi1i2i4h0j6b0lpurie7f8e7e6c5k3mz7tvcwk3M3o3j2k2kznvtpxnz6ye3fxc7f8i4l0qwus0o8g1H2e0IzMw2oqospsroqfsa4FwAxA1AvASTAxA2A4A4A4A4A4A2AmfE0A3A4A4A4A4A4AzAdKArA3A4A4A4A3A4A2ArYLyA4A5A5A5A4A4A3AhLHrA4A4A4A4A3A4A2AsUR1A3A5A5A5A4A4A5AoMPiAuA4A3A4A3A3A2AvBceA2A2A3A5A4A3A6AuEbfAvA4A4A2A2A3A2A2GsiZzA2A2A3A3A4A4B7OrjjwG4A5A3A2A3A3A1KrmbzJ4C3E2I3H8H5M5YslnxN3J3H3A1A2A4A0EzdeqL7H8G1L5K8Q5T5RvYqmSzO1I3F5A1A4E1BzPgnR2C8F9M6N7N7U6Z3eeklzN2P3J4O6A2F4G2Z0qf3L7F9H6I6Q8O5X1eymgxc4R3O3M5A3H2A2azqi3Q7D9I7O4L7X4Q2dwshiW5Q3K2K3N4B0D2DueipP1N2U6A5R2a5W2evYhrYxW4R5F2M3D5A1Bg' },
    mikro: { namn: 'Mikro', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .28, 'Smällen'], [.32, 1, 'Surret']],
      text: 'En vass smäll och sedan ett surr som ligger kvar i flera slag, som en mikro som går.',
      vag: '021y304y2v3y0y3x3021y0w5tzn6s5s7s7r6r6r2l4wy122z2y3x3x3u3v302zr1z3s5i4s5s7r6s5r5q6pyx303122z2y3v3rzx3x2020z0s4u0W5s4r7r6r6r6s6o3x2032zny2y3v1y3w302021y2s3j0e5h7f6i8R6g5R1p02i4P5C6P0VS0A6A9A9A9A9k60Y5A5A7A8A-N-j97yxf_T_F_A-A8A8A4B3x44d8A9A9A6A5A6A6A3Av6p-V9D_A_a_A_A9A8A2Fp0d6C8A8A9A8A6A5A6A2Auri7F-A_A-A_A_A9A7A2Azgf6O6A7A7A9A7A5A3A3AwAjtC9A8A9A-A9A-A8A7A4WtlX4A4A7A8A8A4A4A3AzAsbI4A7A8A9A9A-A8A8A6AxMb3A5A6A7A8A7A5A4A3AzAekA2A9A7A9A-A9A8A6A4AzmS3A5A7A6A8A6A4A4A0AoBS4H6A8A9A_A9A9A7A7A2VnlN5A6A7A8A7A6A5A5A0AusI2Q8A9A9A-A-A6A8A3A0hc5D6A7A8A9A7A5A3A6AwAjyT8A9A7A-A9A9A7A9A4KysZ7R7A7A9A9A5A6A5A1AyhZ7X9' },
    slowtempo: { namn: 'Slowtempo', genre: 'uptempo', bpm: 100, dans: 'hakken', delar: [[0, .7, 'Basen och tonen'], [.74, 1, 'Tonen']],
      text: 'Uptempons kick i halva farten. Basen dras ut, och sist släpper den så att bara tonen sjunger.',
      vag: 'y70__RA__Y_Ab-A_Cl6A4AbAZbA5ArAbtPrAgAlAaoA3AmAiVfnAfApAqAfaA1AtAmAndciAiAsAtAnAAyAyAjApApfUgAkAtAuApAKsAvAlArArJmeAhArAvAwAhCAuAtAnAvAvapeAuAyAwA4AfAF5AwAzA5AulwhA4A8A5A9AhEV9AwA7A9AyLyuB8A1A9A-AkKZ-A6A6A-A7D0vA8AuA-A-ArJY_A8A9A6A-A1vF-GyA-A9A2KbsA-A6A-A-A0xP8E9A-A9A9JZsA_A8A4A9A0wckD-A-AwA-JZUA-A7A5A_A2uzhD-A-A0A-AXRA8A2A7A9Avu3lH9A-A7A-AdOS-A4A8A-Awo4xF9A9A-A-AiLX9A1A8A-A4H1xD9A0A-A8AnKZ-A-A-A-A9A5uB-EuA-A-AwNZxA-A8A7A-AzvL8A5A9A6A3ScZYvZnbUQkdhjLZfohpNLXmhkVAlekhaBnflmcHjmglbKaiggbGofodmFnfUinQhkLqZUemDgfUmfQglVmfNkhigjMlamcmHdghocQLldofSKnlimQJcmamSGcfkfeAlflfjCpjgmcLdpdmbNghbgpHmgSVhHLBB' },
    krach: { namn: 'Krach', genre: 'uptempo', bpm: 150, dans: 'reverse', delar: [[0, .24, 'Det ljusa'], [.28, 1, 'Basen, som en vägg']],
      text: 'Nästan bara bas. Den ljusa delen stängs snabbt, och resten av slaget är en mörk vägg.',
      vag: 'o-72yvSpdq2NwUWlA3Anio2AzA0A-qA8A2A1A-j59AuAwA4A_ARzA0A0A5A9A0sy-AuA3AwA_AvLHsA9AvA5A-A_A4yT-AyA0AwA-A1AqKA9A1A7AyA9A3A-9j8A6AzA5A0A9A7HSlA-AzA3A0A-A5Ay8K-A0A1A7A7A2A7SArA4AyA2AzA8A6AwmR4AuAxAuAxAxArAJnAuAvAuAwAzAzAwpVxAuAvAuAuAuAsAVjAqAtAtAvAvAzAxhdxAvAvAuAuAuAtAhaAqAsAsAvAvAzAxYmwAxAvAvAuAtAtAoUAqAtArAwAvAzAyKruAwAuAvAuAuAuApFAoAtAtAvAvAzAzAtqHxAuAvAuAtAuAsAKmAsAtAtAvAvA0AxnVxAvAvAuAuAtAsAZiAqAtArAvAvAzAxhfwAwAvAvAuAuAuAjZApAtAsAvAvAzAxTmvAxAvAvAuAuAuAoNAqAuAsAwAwA1A0DtuAxAvAvAtAvAuArAAoAtAuAvAwAxA1AwnP0AuAxAuAwAuAqAQmArAuAsAxAwA2Ayja0AwAwAvAwAvAtAhiApAwArAxAwA3AychzAyAwAwAvAvAuApVApAlAcAQAF' },
    hardcore: { namn: 'Hardcore', genre: 'hardcore', bpm: 175, dans: 'hakken', delar: [[0, .38, 'Tonen faller'], [.42, .97, 'Basen, spräckt']],
      text: 'Gabberns kick: en trummaskin som körts så hårt att den spricker. Tonen faller rakt ner i basen.',
      vag: '8_8-4936365624542oH4752A24262A25H4462F36x6254q2Ay405541126Z4l53k2g24T4w5243u2A26N4y56j1U2A24K4Y4342L1A24A3T4P4321DzA1vA3A3A4242A0AzA1UA3A3G3A4111AzA0A12A1A3A3A414zAzAyAzAz1A1A2A2A4242AzA0AyA0Al2AzA0A3A3u40AzAzAyAxAyAg0A0A0A1A2J4230A1AyAyAxAwLO2AzA0A2A2P4x41AzBzAwAxAvAxMMyA0A2A2A3A2A4200U0AzAyAwAwAzbA0AxA2A3A1A3A3132E0JzAxAyAwAzAw0AzAzA1A2N3A2A41w1YzR0AxAxAxAtAxWA0AyA1A3A3A2I3252MzPzG0AzAyAwAxAx1AyA2A2A3A2H3R3x41R0e1AzAyAxAvAzAx0A1AyA2A3A3A0A3y41Ryf1H0AzAyAwArAwJTzAxA1A2A2b3X4A4z12D0P0A0AzAxAvA0Az1AwA2A2A3A3S3B2B421uf0AzA0AyAwApAzJQ1A0A3A2A3A3U3X40421xa0AzAyAyAyAvAztA2AvA1A3A3Q3Y2A4231UtAfATAFB' },
    terror: { namn: 'Terror', genre: 'hardcore', bpm: 250, dans: 'reverse', delar: [[0, .6, 'Tonen faller'], [.65, 1, 'Studsen']],
      text: 'Hardcore, snabbare och hårdare spräckt. Basen hinner studsa en gång till innan nästa slag.',
      vag: '3_-7251627u63LA64z3zA7055A0xA8W84B5Az0A8A8185A3Av4A8A9476A4Ay0A8A-y95U5A4A12A7A9A86t6A5A3eA3A9A9296I6A6A4As5A8A9B-797E7A5A3Az7A8A8N9r97d7A7A5A2Aw4A6A8N9O-797A5A5A5A2Ax6A6A8A8A9A96t7R5A5A5A3AxwA2A6A8A8A9A84m6A6A4A5A3AxA2xA4A7A7A9A8A8w96E4A5A5A4A3AzAoyA3A5A6A8N9J9K7696A6A6A5A4A3A0AzARzA4A7A7A7A7A9A947605m6A5A5A3A3A0AtAcxA3A7A5A8A8A8f8l9746v6A4C3A5A4A2A1AyApuAyA3A7A8A7A9A9A7A7171h5A4A6A5A4A3A3A4A25A7A8A9586A5A5A5Ar2A4A7A7095C6A5A3AzA3zA5A8A7A9A7285C5A4A4A3AzAv2A2A8A7A7A9a8483T5A4A3A4A2AzAqyA4A6A8A8A9C7M8551p6L6A5A4A3A1AyAwzA1A7A5A8A8A8B9H-u9741g6G5A5A5A5A3AyAwAauAyA6A5A6A9A9O9D8k7195q4luAjAaAPADB' },
    speedcore: { namn: 'Speedcore', genre: 'hardcore', bpm: 300, dans: 'hakken', delar: [[0, .68, 'Tonen faller'], [.72, 1, 'Basen']],
      text: 'Från 300 slag i minuten. Det finns ingen svans, för kicken hinner bara falla innan nästa slår till.',
      vag: '--8_9-4-85k-707Oa-P-875B77S-A98d8f7vf9Q9k-7R7A5hD8A-597X8Q8Mx8A9A9898r8F5ZJ9K9A-5-5A6A8Ar8f9A99-7D8A7A88d8A-K79-8o8n7C86J8F9m-O-9-868m8L5zQ7A9A9A78-5W8A8b7G63g8A-T-s9498d8l8F8L5Wl7p7U-A-a97-6S8y8H7A4P7BY7M8A9L-H9c-87519N8A8K8K7Nk9A5A9Y-b-N8h-896t6A8J9A7A8U8fX9N4Z-M9Y-A-j-l-8Z6m6L5A8A7Q7L8y81R6s7L9J9A9I9F9G9n9989u6A8r8h9O8L7A8M7g7-b1A7A7A7A9O-W-H9e4G8686n8z8E8z8c7A8A7A6A6Y7M71U7A6O7A9Z8J-A8t-A-U8k96-56868t8H6h5A8P8h7C8A6A8D6e0j51c8x9Z8A-A9C9C-L9D7A-X5J-69408t7N6N8A7l8t8v7A7A6O4M2A06S6w8Z-n-f-f-W-C-A9A7A-4-1--58f6r7G8A7t8h8J6A7l6q5A6A7iZ9s8a7f9A7A-A9A9G9k-A9W84_789a7r1g8A7A8A8H8A8a8B0AmAbTGUDNBD' },
    frenchcore: { namn: 'Frenchcore', genre: 'frenchcore', bpm: 200, dans: 'reverse', delar: [[0, .47, 'Kicken'], [.5, .98, 'Basen, som en kick till']],
      text: 'Kick på slaget och en distad bas mitt emellan, lika hård som kicken. Det rullar i stället för att stampa.',
      vag: '236245353435336vv969695VA9847PE-187A72A-A97A8A6vA-A_c88A8A8Az6A_A_A-3u8A9A8A6gA-A_A_A_t07A9A8A8A5cJ9A_A_A_A9xx8A8A8A8A6AsVA4A8A9A9A9A6kj4A6A7A7A7A5AvJA1A8A9A9A9A8A5dj2A6A7A7A7A6A5AxAHtA6A8A9A9A9A8A6DuuA4A6A7A7A7A6A5A2AkQAzA7A8A9A9A9A9A7A3QjwA4A6A7A7A7A7A6A5AzAeTAyA6A8A9A9A9A9A8A7A1QfvA3A6A6A2AnAYAJBvDtApAoAqAsAeeA7A4AgAmAuAw0i1ArAgAsAxAvAb2A8AwAhAtAyAw3L2AiAmAvAxAuAE7A6AqAoAxAygt1AuAcAsAwAyAgvA6A2AjAsAwAy1T3AnAkAuAyAvAR4A7AxAiAwAwPv2AzAfAoAyAwAqKA7A5AoApAvAzuj2AuAfArAwAxAjyA6A1AhAuAyAw1MzAkAkAuAyAuDT6A7AsAoAwAyct2AyAgApAyAxAoeA6A4AiAsAyAxuf3AnAfArAwAvAV4A6AvAkAwAyFw3AzAfAnAwAxArHA6A7ApAgAdAWAH' }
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
      kalla.start(startad, g.fran, g.b * SLAG);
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

  /* Över 200 slag i minuten fylls vågen på två slag i stället för ett, annars
     blinkar den mer än tre gånger i sekunden. */
  const varv = o => o.bpm > 200 ? 2 : 1;

  function labb(rot){
    const val = (rot.dataset.kickar || Object.keys(KICKAR).join(',')).split(',').filter(k => KICKAR[k]);
    let nu = KICKAR[rot.dataset.start] ? rot.dataset.start : val[0], ram = 0;
    const id = 'kl' + (++nr);
    rot.classList.add('labb');
    rot.innerHTML =
      '<div class="labb-val" role="group" aria-label="Välj kick">' + val.map(k =>
        '<button class="chip g-' + KICKAR[k].genre + '" type="button" data-kick="' + k + '" aria-pressed="false"><span class="prick"></span>' + KICKAR[k].namn + '</button>').join('') + '</div>' +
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
