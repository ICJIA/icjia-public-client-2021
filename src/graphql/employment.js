/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_JOBS_QUERY = gql`
  query allJobs {
    jobs(sort: "end:desc") {
      id: documentId
      updated_at: updatedAt
      title
      slug
      summary
      category
      published_at: publishedAt
      start
      end
      external {
        title
        url
      }
      posts {
        title
        slug
      }
      tags {
        title
        slug
      }
      attachments {
        url
        name
        updated_at: updatedAt
        created_at: createdAt
      }
    }
  }
`;

const GET_SINGLE_JOB_QUERY = gql`
  query singleJob($slug: String!) {
    jobs(filters: { slug: { eq: $slug } }) {
      id: documentId
      updated_at: updatedAt
      title
      slug
      summary
      body
      category
      published_at: publishedAt
      start
      end
      external {
        title
        url
      }
      posts {
        title
        slug
      }
      tags {
        title
        slug
      }
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
    }
  }
`;

export { GET_ALL_JOBS_QUERY, GET_SINGLE_JOB_QUERY };
