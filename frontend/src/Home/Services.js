import React from "react";
import ServiceCard from "./ServiceCard";
import "./Services.css";
    // Images
import tooth_fillingImg from "../Assets/services_image/tooth_filling.jpeg";
import dental_cleaning from "../Assets/services_image/dental_cleaning.png";
import root_canal from "../Assets/services_image/root_canal_treatment.jpeg";
import tooth_extraction from "../Assets/services_image/tooth_extraction.jpeg";
import dental_implants from "../Assets/services_image/dental implants.jpeg";
import dental_alignment from "../Assets/services_image/dental_alignment.jpeg";
    //  Icons
import extractionIcon from "../Assets/services_icons/extraction_icoon.png";
import root_canalIcon from "../Assets/services_icons/Test_icon.png";
import general_dentistryImg from "../Assets/services_icons/general_dentistry_icon.png";
import implantologyImg from "../Assets/services_icons/Implantology_icon.png";
import orthodonticsImg from "../Assets/services_icons/orthodontics_icon.png";

function Services() {
  const servicesData = [
    {
      image: tooth_fillingImg ,
      icon: general_dentistryImg, 
      title: "Tooth Filling",
      Description_heading: "What is Tooth Filling?",
      Description: [
        "Tooth filling is a common dental treatment used to repair teeth damaged by cavities, decay, minor fractures, or wear.",
        "Cavities form when harmful bacteria attack the tooth enamel and create small holes.",
        "If not treated early, these cavities can grow deeper and cause pain or infection.",
        "Tooth filling restores the tooth’s shape, strength, and normal function.",
        "It also helps prevent further decay and protects the inner layers of the tooth." ],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist carefully examines the affected tooth to assess the damage.",
        "The decayed or damaged portion of the tooth is removed using specialized dental instruments.",
        "The cleaned cavity is disinfected to remove bacteria and debris.",
        "The empty space is filled with a durable dental material such as composite resin, ceramic, or glass ionomer.",
        "The filling is shaped and polished to match the natural tooth.",
        "The dentist ensures proper bite alignment and comfort."]

    },
    {
      image: root_canal,
      icon: root_canalIcon,
      title: "Root Canal Treatment",
      Description_heading: "What is Root Canal?",
      Description: [
        "Root canal treatment is a dental procedure used to save a severely decayed or infected tooth.",
        "Infection occurs when bacteria reach the inner soft tissue of the tooth, known as the pulp.",
        "This condition can cause severe pain, swelling, and sensitivity.",
        "Instead of removing the tooth, the treatment helps preserve the natural tooth structure.",
        "It restores the tooth’s function while eliminating infection."],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist examines the tooth and may take X‑rays to assess the level of infection.",
        "A small opening is made in the tooth to access the infected pulp tissue.",
        "The damaged or infected pulp is carefully removed from inside the tooth.",
        "The inner canals are thoroughly cleaned, disinfected, and shaped to prepare for sealing.",
        "The cleaned canals are filled with a special biocompatible material to prevent reinfection.",
        "A crown or filling is placed on the tooth to restore its strength, appearance, and normal function."]
    },
    {
      image:tooth_extraction,
      icon: extractionIcon,
      title: "Tooth Extraction",
      Description_heading: "What is Tooth Extraction?",
      Description: [
        "Tooth extraction is a dental procedure in which a tooth is carefully removed from its socket in the jawbone.",
        "It is recommended when a tooth is severely damaged or decayed beyond repair.",
        "Extraction may also be necessary in cases of infection or overcrowding.",
        "Impacted wisdom teeth that do not grow properly may also require removal.",
        "The procedure helps protect overall oral health when a tooth cannot be saved."],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist examines the affected tooth and surrounding area.",
        "X‑rays may be taken to assess the tooth’s position and condition.",
        "Local anesthesia is given to numb the area and ensure a comfortable, painless procedure.",
        "The dentist gently loosens the tooth using specialized dental instruments.",
        "The tooth is carefully removed from its socket.",
        "The extraction site is cleaned to prevent infection.",
        "The patient is provided with instructions to support proper healing."]
    },
    {
      image:dental_implants,
      icon: implantologyImg,
      title: "Dental Implants",
      Description_heading: "What is Dental Implants?",
      Description: [
        "Dental implants are a modern and permanent solution for replacing missing teeth.",
        "They are artificial tooth roots made of biocompatible materials, usually titanium.",
        "The implant is surgically placed into the jawbone to support a replacement tooth.",
        "They provide a strong and stable foundation for fixed or removable artificial teeth.",
        "Dental implants look, feel, and function like natural teeth."],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist performs a detailed examination, including X‑rays or scans.",
        "Bone health and jaw structure are evaluated to plan proper implant placement.",
        "The implant is surgically inserted into the jawbone under local anesthesia.",
        "Over time, the implant naturally bonds with the jawbone in a process called osseointegration.",
        "This creates a strong and stable base for the artificial tooth.",
        "After complete healing, a custom-made artificial tooth (crown) is attached to the implant.",
        "The final restoration improves both appearance and chewing function."]
    },
    {
      image: dental_alignment,
      icon:  orthodonticsImg ,
      title: "Dental Alignment (Braces / Orthodontics)",
      Description_heading: "What is Dental Alignment?",
      Description: [
        "Dental alignment, also known as orthodontic treatment, corrects misaligned, crowded, or irregularly spaced teeth.",
        "It also addresses jaw alignment issues and bite problems.",
        "Braces or clear aligners are used to gradually move teeth into their proper position.",
        "The treatment improves both the appearance of the smile and overall oral function.",
        "Proper alignment supports better chewing, speaking, and long‑term dental health."],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist or orthodontist performs a detailed examination.",
        "X‑rays and dental impressions are taken to evaluate tooth and jaw alignment.",
        "A customized treatment plan is created based on the patient’s condition.",
        "Options such as metal braces, ceramic braces, or clear aligners are recommended.",
        "Brackets are attached to the teeth and connected with wires, or clear aligners are provided.",
        "These appliances apply gentle, controlled pressure to move teeth gradually.",
        "Periodic follow‑up visits are scheduled to adjust braces or provide new aligners.",
        "Progress is monitored to ensure proper alignment over time.",
        "Once the desired alignment is achieved, braces are removed.",
        "Retainers may be provided to maintain the corrected position."]
    },
    {
      image: dental_cleaning,
      icon: general_dentistryImg ,
      title: "Dental Cleaning",
      Description_heading: "What is Dental Cleaning?",
      Description: [
        "Dental cleaning is a preventive dental procedure that removes plaque, tartar, and stains from the teeth.",
        "Even with regular brushing and flossing, some areas are difficult to clean properly.",
        "Over time, bacteria can build up and lead to cavities or gum disease.",
        "Professional cleaning helps maintain healthy teeth and gums.",
        "It plays an important role in long‑term oral hygiene and overall dental health."],
      moreInfo_heading: "What we're doing?",
      moreInfo: [
        "The dentist or dental hygienist carefully examines the teeth and gums to assess oral health.",
        "Specialized instruments are used to remove plaque and hardened tartar from the tooth surfaces and along the gum line.",
        "The teeth are polished using a professional cleaning paste to remove stains and smooth the surfaces.",
        "In some cases, fluoride treatment is applied to strengthen the enamel and protect against cavities."]
    }
  ];

  return (
    <div  className="container py-5">

      <h2 className="Services text-center mb-5 fw-bold text-success">
        Our Specialized Dental Services
      </h2>

      <div className="row g-4">

        {servicesData.map((service, index) => (
          <div className="col-12 col-sm-6 col-lg-4" key={index}>
            <ServiceCard service={service} />
          </div>
        ))}

      </div>

    </div>
  );
}

export default Services;