import Image from "next/image";

const FileInput = ({
  id,
  label,
  accept,
  file,
  previewUrl,
  inputRef,
  onChange,
  onReset,
  type,
  optional,
  helperText,
}: FileInputProps) => (
  <section className="file-input">
    <label htmlFor={id}>
      {label}
      {optional && (
        <span className="text-gray-400 font-normal ml-1">(optional)</span>
      )}
    </label>
    {helperText && (
      <p className="text-xs text-gray-500 -mt-1 mb-1">{helperText}</p>
    )}
    <input
      type="file"
      id={id}
      accept={accept}
      hidden
      ref={inputRef}
      onChange={onChange}
    />

    {!previewUrl ? (
      <figure onClick={() => inputRef.current?.click()}>
        <Image
          src="/assets/icons/upload.svg"
          alt="Upload Icon"
          width={24}
          height={24}
        />
        <p>click to upload your {id}</p>
      </figure>
    ) : (
      <div>
        {type === "video" ? (
          <video src={previewUrl} controls />
        ) : (
          <Image src={previewUrl} alt={`Selected ${id}`} fill />
        )}
        <button type="button" onClick={onReset}>
          <Image
            src="/assets/icons/close.svg"
            alt="Close Icon"
            width={16}
            height={16}
          />
        </button>
        <p>{file?.name}</p>
      </div>
    )}
  </section>
);

export default FileInput;
