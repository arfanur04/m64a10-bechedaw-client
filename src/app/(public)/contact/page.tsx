"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "@heroui/react";
import { Mail, Phone } from "lucide-react";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  email: z.string().email("Enter a valid email"),
  message: z.string().trim().min(1, "Write a message").max(2000),
});
type ContactInput = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({ resolver: zodResolver(contactSchema) });

  // The marketplace API has no contact endpoint — this form is UI-only for now.
  const onSubmit = async (values: ContactInput) => {
    void values;
    await new Promise((r) => setTimeout(r, 400));
    setSent(true);
    toast.success("Message received", { description: "We reply within one working day." });
    reset();
  };

  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_480px]">
      <div className="min-w-0">
        <PriceTag>Contact us</PriceTag>
        <h1 className="mt-5 text-4xl font-bold sm:text-5xl">Talk to our team</h1>
        <p className="mt-4 max-w-md text-lg text-ink-soft">We reply within one working day.</p>
        <ul className="mt-8 space-y-3 text-[15px] text-ink-soft">
          <li className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-pine" aria-hidden /> hello@bechedaw.com
          </li>
          <li className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-pine" aria-hidden /> +880 1700-000000
          </li>
        </ul>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="min-w-0 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line" noValidate>
        <h2 className="font-heading text-xl font-semibold">Contact us</h2>
        <Field label="Name" htmlFor="contact-name" error={errors.name?.message}>
          <input id="contact-name" placeholder="Full name" autoComplete="name" className={inputClass} {...register("name")} />
        </Field>
        <Field label="Email" htmlFor="contact-email" error={errors.email?.message}>
          <input id="contact-email" type="email" suppressHydrationWarning placeholder="you@example.com" autoComplete="email" className={inputClass} {...register("email")} />
        </Field>
        <Field label="Message" htmlFor="contact-message" error={errors.message?.message}>
          <textarea id="contact-message" rows={5} placeholder="How can we help?" className={inputClass} {...register("message")} />
        </Field>
        <AppButton type="submit" className="w-full" isPending={isSubmitting} isDisabled={isSubmitting}>
          Send message
        </AppButton>
        {sent ? <p className="text-center text-sm text-pine" role="status">Thanks — your message was received.</p> : null}
      </form>
    </main>
  );
}
