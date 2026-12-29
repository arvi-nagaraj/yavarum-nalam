-- A visitor's sample family now speaks the visitor's language: what each medicine is for, how it is
-- used, and what the family wrote after a call. Medicine names stay in English, as printed.

alter function public.create_sample_family(text) rename to fill_sample_family;
alter function public.fill_sample_family(text) set schema private;

create function private.translate_sample_words(words text, person_language text)
returns text
language sql immutable set search_path = '' as $$
  select coalesce(
    (
      select case person_language
               when 'ta' then translation.ta
               when 'kn' then translation.kn
               when 'hi' then translation.hi
             end
      from (values
        ('knee pain', 'முழங்கால் வலி', 'ಮೊಣಕಾಲು ನೋವು', 'घुटने के दर्द'),
        ('sugar', 'சுகர்', 'ಶುಗರ್', 'शुगर'),
        ('dry eyes', 'கண் வறட்சி', 'ಕಣ್ಣು ಒಣಗುವುದು', 'आँखों के सूखेपन'),
        ('both eyes', 'ரெண்டு கண்ணுலயும்', 'ಎರಡೂ ಕಣ್ಣಿಗೆ', 'दोनों आँखों में'),
        ('4 times a day', 'ஒரு நாளைக்கு 4 தடவை', 'ದಿನಕ್ಕೆ 4 ಸಲ', 'दिन में 4 बार'),
        ('Knee is better. She walked to the temple in the evening.',
         'முழங்கால் பரவாயில்லை. சாயங்காலம் கோயிலுக்கு நடந்து போனாங்க.',
         'ಮೊಣಕಾಲು ಈಗ ಪರವಾಗಿಲ್ಲ. ಸಂಜೆ ದೇವಸ್ಥಾನಕ್ಕೆ ನಡೆದುಕೊಂಡು ಹೋದ್ರು.',
         'घुटना अब बेहतर है। शाम को वे पैदल मंदिर गईं।'),
        ('Knee hurts on the stairs, but she slept well.',
         'படி ஏறும்போது முழங்கால் வலிக்குது, ஆனா நல்லா தூங்கினாங்க.',
         'ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಮೊಣಕಾಲು ನೋಯುತ್ತೆ, ಆದ್ರೆ ಚೆನ್ನಾಗಿ ನಿದ್ದೆ ಮಾಡಿದ್ರು.',
         'सीढ़ियों पर घुटना दुखता है, पर वे अच्छी तरह सोईं।'),
        ('He is walking every morning. He wants to plant tomatoes.',
         'தினமும் காலையில நடக்கிறார். தக்காளி செடி நடணும்னு ஆசைப்படுறார்.',
         'ದಿನಾ ಬೆಳಗ್ಗೆ ವಾಕಿಂಗ್ ಹೋಗ್ತಾರೆ. ಟೊಮೆಟೊ ಗಿಡ ನೆಡಬೇಕು ಅಂತ ಇದ್ದಾರೆ.',
         'वे रोज़ सुबह टहलते हैं। वे टमाटर लगाना चाहते हैं।'),
        ('Exams are over. He is coming home next week.',
         'பரீட்சை முடிஞ்சுது. அடுத்த வாரம் வீட்டுக்கு வர்றான்.',
         'ಪರೀಕ್ಷೆ ಮುಗೀತು. ಮುಂದಿನ ವಾರ ಮನೆಗೆ ಬರ್ತಾನೆ.',
         'परीक्षाएँ ख़त्म हो गईं। वह अगले हफ़्ते घर आ रहा है।')
      ) as translation (en, ta, kn, hi)
      where translation.en = words
    ),
    words
  );
$$;

create function public.create_sample_family(person_language text default 'en')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  new_family_id uuid;
begin
  -- It refuses anyone with an account or a family, so what follows only touches a new copy.
  perform private.fill_sample_family(person_language);

  select person.family_id into new_family_id
  from public.people as person where person.id = private.my_person();

  update public.medicines as medicine
  set purpose = private.translate_sample_words(medicine.purpose, person_language),
      used_on = private.translate_sample_words(medicine.used_on, person_language),
      times_written = private.translate_sample_words(medicine.times_written, person_language)
  where medicine.family_id = new_family_id;

  update public.calls as call
  set note = private.translate_sample_words(call.note, person_language)
  where call.family_id = new_family_id;
end;
$$;

revoke execute on function
  private.fill_sample_family(text),
  private.translate_sample_words(text, text),
  public.create_sample_family(text)
  from public, anon, authenticated, service_role;

grant execute on function public.create_sample_family(text) to authenticated;
