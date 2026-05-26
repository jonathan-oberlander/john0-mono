import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from "@tanstack/react-query";
import React, { useState } from "react";
import "./App.css";

interface UploadMutationData {
  uploadFile: boolean;
}

// Define the standard GraphQL error structure
interface GraphQLErrorMessage {
  message: string;
  locations?: Array<{ line: number; column: number }>;
  path?: string[];
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLErrorMessage[];
}

// Define the GraphQL mutation string
const UPLOAD_MUTATION = `
  mutation UploadFile($file: Upload!) {
    uploadFile(file: $file)
  }
`;

const useUploadFile = () => {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();

      // 1. Operations payload
      const operations = {
        query: UPLOAD_MUTATION,
        variables: {
          file: null, // This must be null initially
        },
      };
      formData.append("operations", JSON.stringify(operations));

      // 2. Map payload
      const map = {
        "0": ["variables.file"],
      };
      formData.append("map", JSON.stringify(map));

      // 3. Attach file
      formData.append("0", file);

      for (const value of formData.values()) {
        console.log(value);
      }

      const response = await fetch("/graphql", {
        method: "POST",
        body: formData,
      });

      const result =
        (await response.json()) as GraphQLResponse<UploadMutationData>;

      if (result.errors) {
        throw new Error(result.errors[0].message || "GraphQL Upload Error");
      }

      return result.data?.uploadFile ?? false;
    },
  });
};

export function FileUploadComponent() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { mutate, isPending, isError, isSuccess, error, data } =
    useUploadFile();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    mutate(selectedFile);
  };

  return (
    <div
      style={{ padding: "20px", border: "1px solid #ccc", borderRadius: "8px" }}
    >
      <h3>Upload File (Pure Fetch + React Query)</h3>
      <input type="file" onChange={handleFileChange} />
      <button
        onClick={handleUpload}
        disabled={!selectedFile || isPending}
        style={{ marginLeft: "10px" }}
      >
        {isPending ? "Uploading..." : "Upload"}
      </button>
      {isSuccess && <p style={{ color: "green" }}>Success! File uploaded: </p>}
      {isError && <p style={{ color: "red" }}>Error: {error.message}</p>}
    </div>
  );
}

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FileUploadComponent />
    </QueryClientProvider>
  );
}

export default App;
